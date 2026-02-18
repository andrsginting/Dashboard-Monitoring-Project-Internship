import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const dashboardConsistency = new Counter('dashboard_consistency');
const HOST = 'http://172.29.240.1:8080';
let referenceValues = null;

export const options = {
  scenarios: {
    concurrent_users: {
      executor: 'shared-iterations',
      vus: 20,
      iterations: 20,
      maxDuration: '5m'
    },
  }
};

export default function() {
  // Step 1: Access dashboard
  let response = http.get(`${HOST}/dashboard`);
  check(response, {
    'dashboard page loads': (r) => r.status === 200
  });

  // Step 2: Wait for React components to render and data to load
  console.log(`VU ${__VU}: Waiting for data population...`);
  sleep(90);

  // Step 3: Get dashboard state
  response = http.get(`${HOST}/dashboard`);
  console.log(`VU ${__VU}: Got response, length: ${response.body.length}`);
  
  try {
    // Log raw HTML for debugging
    console.log(`VU ${__VU}: HTML snippet:`, response.body.slice(0, 500));

    const values = {
      top: extractDashboardTop(response.body),
      bottom: extractDashboardBottom(response.body)
    };

    if (!values.top.total || values.bottom.length === 0) {
      console.log(`VU ${__VU}: No data found, retrying...`);
      sleep(30);
      response = http.get(`${HOST}/dashboard`);
      values.top = extractDashboardTop(response.body);
      values.bottom = extractDashboardBottom(response.body);
    }

    // Store or compare values
    if (!referenceValues) {
      console.log(`VU ${__VU}: Setting reference values:`, JSON.stringify(values, null, 2));
      referenceValues = values;
      dashboardConsistency.add(1);
    } else {
      if (compareValues(values, referenceValues)) {
        console.log(`VU ${__VU}: Values match reference`);
        dashboardConsistency.add(1);
      } else {
        console.error(`VU ${__VU}: Values mismatch:`, {
          expected: referenceValues,
          got: values
        });
      }
    }
  } catch (error) {
    console.error(`VU ${__VU}: Error:`, error);
  }
}

function extractDashboardTop(html) {
  const values = {
    total: 0,
    down: 0,
    problem: 0,
    warning: 0,
    healthy: 0
  };

  try {
    // Match based on your actual React component structure
    const topSection = html.match(/<div[^>]*dashboard-content-top[^>]*>(.*?)<\/div>/s);
    if (!topSection) {
      console.log('Top section regex failed. HTML sample:', html.slice(0, 200));
      return values;
    }

    // Extract condition cards
    const cards = topSection[1].match(/<div[^>]*condition-cards[^>]*>(.*?)<\/div>/gs);
    if (!cards) {
      console.log('Cards section not found in:', topSection[1].slice(0, 200));
      return values;
    }

    // Process each card's value
    const cardMatches = cards[0].matchAll(/<div[^>]*text-3xl[^>]*>(\d+)[^>]*>.*?<div[^>]*>(.*?)<\/div>/gs);
    for (const match of cardMatches) {
      const value = parseInt(match[1]);
      const label = match[2].toLowerCase().trim();
      
      if (label.includes('total')) values.total = value;
      if (label.includes('down')) values.down = value;
      if (label.includes('problem')) values.problem = value;
      if (label.includes('warning')) values.warning = value;
      if (label.includes('healthy')) values.healthy = value;
    }

  } catch (error) {
    console.error('Error extracting top values:', error);
  }

  return values;
}

function extractDashboardBottom(html) {
  const systems = [];

  try {
    // Match the system grid based on your React component
    const gridSection = html.match(/<div[^>]*class="system-grid[^>]*>(.*?)<\/div>/s);
    if (!gridSection) {
      console.log('Grid section not found');
      return systems;
    }

    // Extract each system card
    const cardMatches = gridSection[1].matchAll(/<div[^>]*class="system-card[^>]*>(.*?)<\/div>/gs);
    for (const [_, cardContent] of cardMatches) {
      const name = cardContent.match(/<h3[^>]*>(.*?)<\/h3>/)?.[1]?.trim();
      const status = cardContent.match(/status-text[^>]*>(.*?)<\/span>/)?.[1]?.trim();
      
      if (name && status) {
        systems.push({ name, status });
      }
    }

  } catch (error) {
    console.error('Error extracting bottom values:', error);
  }

  return systems;
}

function compareValues(current, reference) {
  // Compare top section
  const topMatch = JSON.stringify(current.top) === JSON.stringify(reference.top);
  
  // Compare bottom section
  const bottomMatch = current.bottom.length === reference.bottom.length &&
    current.bottom.every((sys, idx) => 
      sys.name === reference.bottom[idx].name && 
      sys.status === reference.bottom[idx].status
    );

  if (!topMatch) console.log('Top section mismatch');
  if (!bottomMatch) console.log('Bottom section mismatch');

  return topMatch && bottomMatch;
}
