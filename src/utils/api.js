// Local database API
export const dbApi = '/api';

// External API
export const externalApi = '/external';

export const fetchExternalData = async (endpoint) => {
  try {
    const response = await fetch(`${externalApi}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${process.env.VITE_OPMANAGER_API_KEY}`,
      }
    });
    return await response.json();
  } catch (error) {
    console.error('External API error:', error);
    throw error;
  }
};
