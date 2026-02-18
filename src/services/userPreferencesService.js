class UserPreferencesService {
  constructor() {
    this.storageKey = 'userPreferences';
    this.preferences = this.loadPreferences();
  }

  loadPreferences() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Error loading preferences:', error);
      return {};
    }
  }

  savePreferences() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.preferences));
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  }

  getPreference(username, key) {
    if (!this.preferences[username]) return null;
    return this.preferences[username][key];
  }

  savePreference(username, key, value) {
    if (!this.preferences[username]) {
      this.preferences[username] = {};
    }
    this.preferences[username][key] = value;
    this.savePreferences();
  }

  saveAllPendingPreferences(username) {
    if (this.preferences[username]) {
      this.savePreferences();
    }
  }

  resetTutorial(username) {
    if (username) {
      this.savePreference(username, 'tutorialCompleted', false);
      this.savePreference(username, 'lastResetTime', new Date().toISOString());
    }
  }
}

export const userPreferences = new UserPreferencesService();
