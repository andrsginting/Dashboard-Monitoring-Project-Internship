import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import HighlightOverlay from './HighlightOverlay';
import { userPreferences } from '../services/userPreferencesService';

export const resetTutorial = () => {
  const username = localStorage.getItem('loggedInUser');
  if (username) {
    userPreferences.savePreference(username, 'tutorialCompleted', false);
    userPreferences.savePreference(username, 'completedAt', null);
    sessionStorage.removeItem('tutorialChecked');
    window.location.reload();
  }
};

const Tutorial = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);

  useEffect(() => {
    const checkTutorialStatus = () => {
      const username = localStorage.getItem('loggedInUser');
      if (!username) return;

      const tutorialStatus = userPreferences.getPreference(username, 'tutorialCompleted');
      const lastCompletionTime = userPreferences.getPreference(username, 'completedAt');
      
      // Only show tutorial if never completed or explicitly reset
      if (tutorialStatus === false || tutorialStatus === null) {
        // Check if it's a new session
        const isNewSession = !sessionStorage.getItem('tutorialChecked');
        if (isNewSession) {
          setIsVisible(true);
          sessionStorage.setItem('tutorialChecked', 'true');
        }
      }
    };

    // Small delay to ensure auth is checked first
    const timer = setTimeout(checkTutorialStatus, 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (isMobile) return null;

  const steps = [
    {
      id: 0,
      name: 'welcome',
      selector: null,
      arrowDirection: null,
      arrowOffset: null,
      modalPosition: { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' },
      component: (
        <div className="space-y-4 text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Welcome to the Dashboard!</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Selamat Datang di halaman Dashboard, disini akan dijelaskan fitur-fitur yang ada.<br />
            Tutorial ini bisa di skip dan bisa di ulang lagi di halaman setting.
          </p>
        </div>
      ),
    },
    {
      id: 1,
      name: 'Theme',
      selector: '.header-theme .border', // Target the theme toggle button directly
      arrowDirection: 'down',
      arrowConfig: {
        size: 'w-12 h-12',
        color: 'text-blue-500',
        shadowColor: 'rgba(59,130,246,0.5)',
        strokeWidth: '4',
        transformX: '-50%',
        transformY: '0'
      },
      arrowOffset: { xPercent: 0.5, yPercent: 0 },
      // Remove arrowManualOffset and arrowParentSelector for this step
      modalPosition: { top: '150px', right: '5px'},
      component: (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Ligt Mode & Dark Mode</h2>
          <p className="text-gray-600 dark:text-gray-300">
          Tombol ini dapat mengubah tema tampilan yang dipilih:
          <ul className="list-disc ml-5 mt-2">
          <li>Mode terang: Latar putih</li>
    <li>Mode gelap: Latar gelap</li>
    <li>Gunakan tombol tema di pojok kanan atas untuk mengganti</li>
            </ul>
          </p>
        </div>
      ),
    },
    {
      id: 2,
      name: 'Navigation',
      selector: '.navbar-inner', // highlight the actual navbar DOM
      arrowDirection: 'left',
      arrowConfig: {
        size: 'w-12 h-12',
        color: 'text-blue-500',
        shadowColor: 'rgba(59,130,246,0.5)',
        strokeWidth: '4',
        transformX: '0',
        transformY: '-50%'
      },
      arrowOffset: { xPercent: 1, yPercent: 0.5 },
      arrowParentSelector: '.navbar-inner', // ensure arrow follows the navbar
      arrowManualOffset: { x: 250, y: 0 }, // example: move arrow 24px left from the edge
      modalPosition: { left: '300px', top: '60%', transform: 'translateY(-50%)' },
      component: (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Navigation Bar</h2>
          <p className="text-gray-600 dark:text-gray-300">
          👈 Arahkan kursor ke bagian samping untuk membuka menu. Di sana ada:
          <ul className="list-disc ml-5 mt-2">
          <li>Dashboard – Tampilan utama sistem</li>
          <li>Data Insight – Grafik dan laporan</li>
              <li>Settings – Kelola pengguna & buka tutorial</li>
            </ul>
          </p>
        </div>
      ),
    },
    {
      id: 3,
      name: 'Status Overview',
      selector: '.condition-cards',
      arrowDirection: 'up', // <-- change to 'up' to point above
      arrowConfig: {
        size: 'w-12 h-12',
        color: 'text-blue-500',
        shadowColor: 'rgba(59,130,246,0.5)',
        strokeWidth: '4',
        transformX: '-50%',
        transformY: '0'
      },
      arrowOffset: { xPercent: 0.5, yPercent: 0 }, // top center of the card
      // No manual offset needed
      arrowManualOffset: { x: 0, y: 120 },
      modalPosition: { top: '300px', left: '50%', transform: 'translateX(-50%)' },
      component: (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">System Status Cards</h2>
          <p className="text-gray-600 dark:text-gray-300">
          Kotak-kotak ini menunjukkan kondisi sistem secara keseluruhan:
          <ul className="list-disc ml-5 mt-2">
          <li>Anda bisa meng-Klik status (Sehat, Peringatan, dll.) untuk melihat rincian</li>
    <li>Arahkan mouse untuk lihat perangkat di tiap status</li>
    <li>Warna menunjukkan kondisi: Hijau (Sehat) → Merah (Bermasalah)</li>
            </ul>
          </p>
        </div>
      ),
    },
    {
      id: 4,
      name: 'System Details',
      selector: '.system-grid',
      arrowDirection: 'down',
      arrowConfig: {
        size: 'w-12 h-12',
        color: 'text-blue-500',
        shadowColor: 'rgba(59,130,246,0.5)',
        strokeWidth: '4',
        transformX: '-50%',
        transformY: '-100%'
      },
      // Add fixed positioning for arrow
      arrowManualOffset: { x: 0, y: -1500 }, // Adjust this value to position arrow closer to grid
      modalPosition: { bottom: '65%', left: '75%', transform: 'translateX(-50%)' },
      component: (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">System Details</h2>
          <p className="text-gray-600 dark:text-gray-300">
          Tiap kotak sistem berisi:
          <ul className="list-disc ml-5 mt-2">
          <li>Jumlah perangkat per status</li>
      <li>Ringkasan status cepat dalam bentuk grafik</li>
      <li>Klik "Lihat Detail" untuk info lebih lengkap</li>
            </ul>
          </p>
        </div>
      ),
    },
    {
      id: 5,
      name: 'View Details',
      selector: '.view-detail-btn',
      arrowDirection: 'down',
      arrowOffset: { xPercent: 0.5, yPercent: 0 },
      arrowConfig: {
        size: 'w-12 h-12',
        color: 'text-blue-500',
        shadowColor: 'rgba(59,130,246,0.5)',
        strokeWidth: '4',
        transformX: '0',
        transformY: '-50%'
      },
      arrowManualOffset: { x: 0, y: -90 }, // no manual offset
      modalPosition: { top: '50%', left: '400px', transform: 'translateY(-50%)' },
      component: (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Detailed Information</h2>
          <p className="text-gray-600 dark:text-gray-300">
          Klik tombol "View Detail" untuk melihat:
            <ul className="list-disc ml-5 mt-2">
            <li>Daftar lengkap perangkat dan statusnya</li>
    <li>Informasi Device server</li>
    <li>Status Monitor Device</li>
            </ul>
          </p>
        </div>
      ),
    }
  ];

  const handleComplete = () => {
    const username = localStorage.getItem('loggedInUser');
    if (username) {
      userPreferences.savePreference(username, 'tutorialCompleted', true);
      userPreferences.savePreference(username, 'completedAt', new Date().toISOString());
      sessionStorage.setItem('tutorialChecked', 'true');
    }
    setIsVisible(false);
  };

  const handleNext = () => {
    if (currentStepIndex === steps.length - 1) {
      handleComplete();
    } else {
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setCurrentStepIndex(prev => prev - 1);
  };

  const handleSkip = () => {
    handleComplete();
  };

  if (!isVisible) return null;

  const currentStep = steps[currentStepIndex];

  return (
    <div className="fixed inset-0 z-[10000]" style={{ pointerEvents: 'none' }}>
      {/* Show dark background for welcome step */}
      {currentStepIndex === 0 && (
        <div className="fixed inset-0 bg-black/80 z-[9999]" style={{ pointerEvents: 'auto' }} />
      )}
      {/* Only show HighlightOverlay if not the welcome step */}
      {currentStep.selector && (
        <HighlightOverlay 
          selector={currentStep.selector} 
          arrowDirection={currentStep.arrowDirection}
          arrowOffset={currentStep.arrowOffset}
          arrowManualOffset={currentStep.arrowManualOffset}
          arrowParentSelector={currentStep.arrowParentSelector}
          arrowConfig={currentStep.arrowConfig}
        />
      )}
      <div 
        className="fixed w-full max-w-lg p-6 !inset-shadow-xs !drop-shadow-md"
        style={{ 
          pointerEvents: 'auto',
          zIndex: 10001,
          ...currentStep.modalPosition
        }}
      >
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6">
          {currentStep.component}

          <div className="mt-6 flex justify-center">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`h-2 w-12 mx-1 rounded-full ${
                  index <= currentStepIndex
                    ? 'bg-blue-600'
                    : 'bg-gray-200 dark:bg-gray-700'
                }`}
              />
            ))}
          </div>

          <div className="mt-6 flex justify-between">
            {/* Hide Back button on welcome step */}
            <button
              onClick={handleBack}
              disabled={currentStepIndex === 0}
              style={currentStepIndex === 0 ? { visibility: 'hidden' } : {}}
              className={`flex items-center px-4 py-2 rounded-md text-sm
                ${currentStepIndex === 0
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back
            </button>

            <button
              onClick={handleSkip}
              className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            >
              Skip Tutorial
            </button>

            <button
              onClick={handleNext}
              className="flex items-center px-4 py-2 rounded-md text-sm text-white bg-blue-600 hover:bg-blue-700"
            >
              {currentStepIndex === steps.length - 1 ? (
                <>
                  Finish
                  <Check className="h-4 w-4 ml-1" />
                </>
              ) : (
                <>
                  {currentStepIndex === 0 ? "Start Tutorial" : "Next"}
                  <ChevronRight className="h-4 w-4 ml-1" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tutorial;