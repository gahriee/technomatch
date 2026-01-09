# Hostinger Deployment Guide

This guide will help you deploy your Laravel backend + React frontend application on Hostinger.

## Project Structure on Hostinger

```
public_html/
├── .htaccess                    # Root routing configuration
├── backend/                     # Laravel backend
│   ├── app/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   ├── public/
│   │   ├── .htaccess           # Backend API routing
│   │   └── index.php
│   ├── resources/
│   ├── routes/
│   ├── storage/
│   ├── vendor/
│   └── .env
└── frontend/                    # React frontend
    ├── .htaccess               # Frontend SPA routing
    ├── dist/                   # Built React app
    │   ├── index.html
    │   ├── assets/
    │   └── ...
    └── src/
```

## Deployment Steps

### 1. Prepare Your Application

#### Backend (Laravel)
1. **Build the frontend first:**
   ```bash
   cd frontend
   npm install
   npm run build
   ```

2. **Configure Laravel for production:**
   - Update `backend/.env` with production settings
   - Set `APP_ENV=production`
   - Set `APP_DEBUG=false`
   - Configure database credentials
   - Set `APP_URL=https://yourdomain.com`

3. **Install dependencies:**
   ```bash
   cd backend
   composer install --optimize-autoloader --no-dev
   ```

#### Frontend (React)
1. **Build the React application:**
   ```bash
   cd frontend
   npm install
   npm run build
   ```

### 2. Upload to Hostinger

1. **Upload the entire project structure to `public_html/`**
2. **Ensure the following files are uploaded:**
   - Root `.htaccess` (for routing)
   - `backend/` folder with all Laravel files
   - `frontend/dist/` folder (built React app)
   - `frontend/.htaccess` (for SPA routing)

### 3. Configure Hostinger

#### Database Setup
1. Create a MySQL database in Hostinger control panel
2. Update `backend/.env` with database credentials:
   ```env
   DB_CONNECTION=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_DATABASE=your_database_name
   DB_USERNAME=your_username
   DB_PASSWORD=your_password
   ```

#### File Permissions
Set the following permissions:
- `backend/storage/` - 755 (recursive)
- `backend/bootstrap/cache/` - 755 (recursive)

#### Environment Configuration
1. Copy `backend/.env.example` to `backend/.env`
2. Update the following settings:
   ```env
   APP_NAME="Your App Name"
   APP_ENV=production
   APP_KEY=base64:your_generated_key
   APP_DEBUG=false
   APP_URL=https://yourdomain.com
   
   DB_CONNECTION=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_DATABASE=your_database_name
   DB_USERNAME=your_username
   DB_PASSWORD=your_password
   ```

### 4. Laravel Setup Commands

Run these commands via Hostinger's terminal or SSH:

```bash
cd backend
php artisan key:generate
php artisan migrate
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

### 5. Configure Cron Jobs (Optional)

If you have scheduled tasks, add this cron job in Hostinger:
```
* * * * * cd /home/yourusername/public_html/backend && php artisan schedule:run >> /dev/null 2>&1
```

## How the Routing Works

### Root `.htaccess`
- Routes `/api/*` requests to Laravel backend
- Routes `/admin/*`, `/professor/*`, `/student/*`, `/web/*` to Laravel backend
- Routes all other requests to React frontend

### Frontend `.htaccess`
- Handles React Router client-side routing
- Serves static assets with proper caching
- Redirects all non-API requests to `index.html`

### Backend `.htaccess`
- Handles Laravel routing
- Includes CORS headers for API requests
- Security headers for protection

## Testing Your Deployment

1. **Test API endpoints:**
   - `https://yourdomain.com/api/health`
   - `https://yourdomain.com/api/auth/login`

2. **Test frontend routing:**
   - `https://yourdomain.com/` (should load React app)
   - `https://yourdomain.com/dashboard` (should load React app)

3. **Test admin routes:**
   - `https://yourdomain.com/admin/` (should load Laravel admin)

## Troubleshooting

### Common Issues

1. **500 Internal Server Error:**
   - Check file permissions on `storage/` and `bootstrap/cache/`
   - Verify `.env` configuration
   - Check Laravel logs in `backend/storage/logs/`

2. **Frontend not loading:**
   - Ensure `frontend/dist/` folder is uploaded
   - Check if `frontend/.htaccess` is present
   - Verify root `.htaccess` is configured correctly

3. **API requests failing:**
   - Check CORS configuration
   - Verify backend `.htaccess` is present
   - Check Laravel routes are properly cached

4. **Database connection issues:**
   - Verify database credentials in `.env`
   - Ensure database exists in Hostinger
   - Check if migrations have been run

### File Structure Verification

Ensure your `public_html/` contains:
```
public_html/
├── .htaccess
├── backend/
│   ├── public/
│   │   └── .htaccess
│   ├── .env
│   └── ... (all Laravel files)
└── frontend/
    ├── .htaccess
    └── dist/
        ├── index.html
        └── assets/
```

## Security Considerations

1. **Never upload sensitive files:**
   - `.env` files with development settings
   - `node_modules/` folders
   - Development build files

2. **Set proper file permissions:**
   - Storage directories: 755
   - Configuration files: 644
   - Executable files: 755

3. **Use HTTPS:**
   - Configure SSL certificate in Hostinger
   - Update `APP_URL` to use `https://`

## Performance Optimization

1. **Enable Laravel optimizations:**
   ```bash
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```

2. **Frontend optimizations:**
   - Static assets are cached for 1 month
   - Gzip compression is enabled
   - Images are optimized

This setup provides a complete deployment solution for your Laravel + React application on Hostinger with proper routing, security, and performance optimizations.
