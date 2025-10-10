// API Configuration
const API_CONFIG = {
    BASE_URL: 'https://king-chatbot-backend.vercel.app',
    ENDPOINTS: {
        // Authentication
        LOGIN: '/login',
        USERS: '/users',
        
        // Chat System
        CHAT: '/chat',
        HISTORY: '/history',
        
        // Memory Management
        MEMORY: '/memory',
        
        // Stored Procedures
        PROCEDURES: '/procedures',
        
        // Settings Management
        SETTINGS: '/settings',
        EXPORT: '/export',
        
        // System
        HEALTH: '/'
    },
    
    // Helper functions
    getUserSettingsUrl: (userId = 'user') => `${API_CONFIG.BASE_URL}/settings/${userId}`,
    getExportUrl: (userId = 'user') => `${API_CONFIG.BASE_URL}/export/${userId}`,
    getHistoryUrl: (userId = 'user') => `${API_CONFIG.BASE_URL}/history/${userId}`
};

// Export for use in other files
window.API_CONFIG = API_CONFIG;