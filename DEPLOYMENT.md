# GitHub Deployment Instructions

## Step 1: Create GitHub Repository

1. Go to [GitHub](https://github.com) and sign in
2. Click the "+" icon in the top right and select "New repository"
3. Repository name: `real-time-collaboration-app`
4. Description: `Real-time collaborative document editing app with Node.js, React, Socket.io`
5. Make it **Public** (or Private if you prefer)
6. **DO NOT** initialize with README, .gitignore, or license (we already have these)
7. Click "Create repository"

## Step 2: Push to GitHub

Once the repository is created, run these commands:

```bash
# Add the remote repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/real-time-collaboration-app.git

# Push to GitHub
git push -u origin master
```

## Step 3: Deploy to Production (Optional)

### Option A: Vercel (Recommended for Frontend)

1. Install Vercel CLI: `npm i -g vercel`
2. Run: `vercel` in the project root
3. Follow the prompts to deploy

### Option B: Heroku (Full Stack)

1. Install Heroku CLI
2. Run: `heroku create your-app-name`
3. Add PostgreSQL and Redis addons
4. Set environment variables
5. Deploy: `git push heroku master`

### Option C: Railway

1. Connect your GitHub account to Railway
2. Import the repository
3. Set environment variables
4. Deploy automatically

## Environment Variables for Production

Make sure to set these in your hosting platform:

```
NODE_ENV=production
PORT=3001
DB_HOST=your-database-host
DB_PORT=5432
DB_NAME=collaboration_app
DB_USER=your-db-user
DB_PASSWORD=your-db-password
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDISC_PASSWORD=your-redis-password
JWT_SECRET=your-secure-jwt-secret
JWT_EXPIRES_IN=7d
```

## Notes

- The `server/index-simple.js` file is for demo without database
- Use `server/index.js` for production with PostgreSQL and Redis
- Update the CORS origins in production to match your domain
- Consider using HTTPS in production for WebSocket connections
