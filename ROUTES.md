# Routes and Access Control

## Admin-Protected Routes

### Page Routes (Protected by Middleware)

1. **`/admin/dashboard`** ✅ **ADMIN ONLY**
   - **Access**: Requires admin login
   - **Protection**: Middleware redirects to `/admin/login` if not authenticated
   - **Purpose**: Admin dashboard for uploading documents
   - **File**: `app/admin/dashboard/page.js`

### API Routes (Protected by Code)

1. **`POST /api/admin/upload`** ✅ **ADMIN ONLY**
   - **Access**: Requires admin session cookie
   - **Protection**: Checks `admin_session` cookie, returns 401 if not admin
   - **Purpose**: Upload documents to S3 and Gemini File Search
   - **File**: `app/api/admin/upload/route.js`
   - **Error**: Returns `401 Unauthorized` if not admin

## Public Routes

### Page Routes

1. **`/`** 🌐 **PUBLIC**
   - **Access**: Anyone can access
   - **Purpose**: User-facing Q&A page
   - **File**: `app/page.js`

2. **`/admin/login`** 🌐 **PUBLIC**
   - **Access**: Anyone can access
   - **Purpose**: Admin login page
   - **File**: `app/admin/login/page.js`

### API Routes

1. **`POST /api/admin/login`** 🌐 **PUBLIC**
   - **Access**: Anyone can access
   - **Purpose**: Authenticate admin and set session cookie
   - **File**: `app/api/admin/login/route.js`
   - **Returns**: Sets `admin_session` cookie on success

2. **`DELETE /api/admin/login`** 🌐 **PUBLIC** (but requires admin session)
   - **Access**: Anyone can call (but only clears cookie)
   - **Purpose**: Logout admin
   - **File**: `app/api/admin/login/route.js`

3. **`GET /api/admin/check`** 🌐 **PUBLIC**
   - **Access**: Anyone can access
   - **Purpose**: Check if current session is admin
   - **File**: `app/api/admin/check/route.js`
   - **Returns**: `{ isAdmin: true/false }`

4. **`POST /api/search`** 🌐 **PUBLIC**
   - **Access**: Anyone can access
   - **Purpose**: Search college information using AI
   - **File**: `app/api/search/route.js`

## Access Control Summary

| Route | Access Level | Protection Method |
|-------|-------------|------------------|
| `/` | Public | None |
| `/admin/login` | Public | None |
| `/admin/dashboard` | **Admin Only** | Middleware + Cookie Check |
| `POST /api/admin/login` | Public | None |
| `DELETE /api/admin/login` | Public | None |
| `GET /api/admin/check` | Public | None |
| `POST /api/admin/upload` | **Admin Only** | Cookie Check (401 if not admin) |
| `POST /api/search` | Public | None |

## Authentication Flow

1. **Admin Login**:
   - User visits `/admin/login`
   - Enters credentials
   - `POST /api/admin/login` verifies credentials against MongoDB
   - On success, sets `admin_session` cookie
   - Redirects to `/admin/dashboard`

2. **Accessing Protected Routes**:
   - Middleware checks for `admin_session` cookie on `/admin/dashboard`
   - API routes check cookie in code
   - If cookie is missing or invalid → redirect/login or return 401

3. **Logout**:
   - Call `DELETE /api/admin/login`
   - Clears `admin_session` cookie
   - Redirect to `/admin/login`

## Security Notes

- **Session Cookie**: `admin_session` cookie is httpOnly (not accessible via JavaScript)
- **Cookie Expiry**: 7 days
- **Production**: Cookie should be `secure: true` in production (HTTPS only)
- **No CSRF Protection**: Currently no CSRF protection (add for production)
- **No Rate Limiting**: Currently no rate limiting (add for production)

