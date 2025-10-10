# King Chatbot Backend Integration

## API Base URL
`https://king-chatbot-backend.vercel.app`

All files have been updated to use this URL.

## Available Endpoints

### Authentication
- `POST /login` - Login with username/password
- `POST /users` - Create new user

### Chat System
- `POST /chat` - Send message to AI
- `GET /history` - Get chat history

### Memory Management
- `GET /memory` - List all memories
- `POST /memory` - Add new memory
- `DELETE /memory/{id}` - Delete memory by ID

### User Management
- `GET /users` - List all users
- `DELETE /users/{id}` - Delete user by ID

### Stored Procedures
- `POST /procedures` - Create stored procedure
- `GET /procedures` - List all procedures
- `POST /procedures/{name}/execute` - Execute procedure
- `DELETE /procedures/{id}` - Delete procedure by ID

### Settings Management
- `GET /settings/{user_id}` - Get user settings
- `POST /settings/{user_id}` - Save user settings
- `POST /settings/{user_id}/reset` - Reset settings to default

### Data Management
- `DELETE /history/{user_id}` - Clear chat history
- `POST /export/{user_id}` - Export user data

### System
- `GET /` - Health check

## Authentication Flow

1. **User Registration** → Create account via `/users`
2. **User Login** → Login via `/login` endpoint
3. **Access Token** → Receive JWT access token
4. **API Calls** → Use Bearer token for authenticated requests
5. **Settings Sync** → Load/save user preferences from server

## Setup Steps

1. Backend is already deployed at `https://king-chatbot-backend.vercel.app`
2. All files updated with correct API URL
3. Test user registration and login
4. Verify all API endpoints are working
5. Settings management integrated with server
6. Chat system with full data persistence ready