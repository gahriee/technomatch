// Backend API configuration
export const API_CONFIG = {
    BASE_URL: 'http://technomatch.fun',
};

// Helper function to get full API URL
export const getApiUrl = (endpoint) => {
    return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Helper function to get storage URL for files
export const getStorageUrl = (filePath) => {
    if (!filePath) return null;
    return `${API_CONFIG.BASE_URL}/storage/${filePath}`;
};
