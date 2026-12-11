export const tutorialLength = 6;
const tutorialKey = "alpess-training-v1";

export function readProgress(key) {
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      const value = JSON.parse(window[name].getItem(key));
      if (value) return value;
    } catch {
      // Try the other storage area.
    }
  }
  return null;
}

export function writeProgress(key, value) {
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      window[name].setItem(key, JSON.stringify(value));
      return;
    } catch {
      // The current tab can keep working if storage is unavailable.
    }
  }
}

export function readTutorialProgress() {
  return readProgress(tutorialKey);
}

export function writeTutorialProgress(value) {
  writeProgress(tutorialKey, value);
}
