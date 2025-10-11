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
        SEARCH: '/search/messages',
        STATUS: '/status',
        
        // Memory Management
        MEMORY: '/memory',
        
        // Stored Procedures
        PROCEDURES: '/procedures',
        EXECUTE_PROCEDURE: (name) => `/procedures/${name}/execute`,
        
        // Settings Management
        SETTINGS: '/settings',
        USER_SETTINGS: '/settings/user',
        RESET_SETTINGS: '/settings/user/reset',
        
        // Data Management
        EXPORT: '/export',
        EXPORT_USER: '/export/user',
        CLEAR_HISTORY: '/history/user',
        
        // System
        HEALTH: '/'
    },
    
    // Helper functions
    getUserSettingsUrl: (userId = 'user') => `${API_CONFIG.BASE_URL}/settings/${userId}`,
    getExportUrl: (userId = 'user') => `${API_CONFIG.BASE_URL}/export/${userId}`,
    getHistoryUrl: (userId = 'user') => `${API_CONFIG.BASE_URL}/history/${userId}`,
    getUserUrl: (userId) => `${API_CONFIG.BASE_URL}/users/${userId}`,
    getMemoryUrl: (memoryId) => `${API_CONFIG.BASE_URL}/memory/${memoryId}`,
    getProcedureUrl: (procedureId) => `${API_CONFIG.BASE_URL}/procedures/${procedureId}`,
    
    // Request helpers with CSRF protection
    getAuthHeaders: (token) => ({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-CSRF-Token': sessionStorage.getItem('csrf-token') || 'no-token'
    }),
    
    // Status codes
    STATUS: {
        OK: 200,
        CREATED: 201,
        UNAUTHORIZED: 401,
        FORBIDDEN: 403,
        NOT_FOUND: 404,
        SERVER_ERROR: 500
    }
};

// Export for use in other files
window.API_CONFIG = API_CONFIG;