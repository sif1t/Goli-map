# Goli-Map - Deployment Guide

## Deploy to Vercel (Recommended)

Vercel is the easiest platform for deploying Next.js applications.

### Prerequisites
- GitHub account
- Vercel account (free tier available)
- Your code pushed to GitHub

### Step-by-Step Deployment

#### 1. Push to GitHub

\`\`\`bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Goli-Map application"

# Create repository on GitHub, then:
git remote add origin https://github.com/yourusername/goli-map.git
git branch -M main
git push -u origin main
\`\`\`

#### 2. Connect to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Sign up/Sign in with GitHub
3. Click "Add New..." → "Project"
4. Import your goli-map repository
5. Configure project:
   - Framework Preset: Next.js (auto-detected)
   - Root Directory: ./
   - Build Command: \`npm run build\` (default)
   - Output Directory: .next (default)

#### 3. Add Environment Variables

In Vercel project settings:

1. Go to "Settings" → "Environment Variables"
2. Add these variables:

\`\`\`
Name: NEXT_PUBLIC_SUPABASE_URL
Value: https://xxxxx.supabase.co

Name: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: eyJhbGc...your_actual_anon_key
\`\`\`

3. Make sure to add them for:
   - Production
   - Preview (optional)
   - Development (optional)

#### 4. Deploy

1. Click "Deploy"
2. Wait 2-3 minutes for build
3. Visit your live URL: \`https://goli-map-xxxxx.vercel.app\`

#### 5. Configure Custom Domain (Optional)

1. Go to "Settings" → "Domains"
2. Add your domain: \`goli-map.com\`
3. Follow DNS configuration instructions
4. Wait for DNS propagation (up to 48 hours)

### Continuous Deployment

After initial setup:
- Every push to \`main\` = automatic production deployment
- Every pull request = preview deployment
- Instant rollbacks available

---

## Deploy to Netlify

### Step-by-Step

#### 1. Push to GitHub (same as above)

#### 2. Connect to Netlify

1. Go to [netlify.com](https://netlify.com)
2. Sign up/Sign in
3. Click "Add new site" → "Import an existing project"
4. Choose GitHub
5. Select your repository

#### 3. Configure Build Settings

\`\`\`
Build command: npm run build
Publish directory: .next
\`\`\`

#### 4. Add Environment Variables

In Netlify site settings:
1. Go to "Site settings" → "Environment variables"
2. Add:
   - \`NEXT_PUBLIC_SUPABASE_URL\`
   - \`NEXT_PUBLIC_SUPABASE_ANON_KEY\`

#### 5. Deploy

Click "Deploy site" and wait for build to complete.

### Important: Add next.config.js

For Netlify, ensure your \`next.config.ts\` has:

\`\`\`typescript
const nextConfig: NextConfig = {
  output: 'standalone', // For Netlify
};
\`\`\`

---

## Deploy to Railway

Railway provides full-stack deployment with database hosting.

### Step-by-Step

#### 1. Create Railway Account

1. Go to [railway.app](https://railway.app)
2. Sign up with GitHub

#### 2. Create New Project

1. Click "New Project"
2. Choose "Deploy from GitHub repo"
3. Select your goli-map repository

#### 3. Configure Environment

Railway auto-detects Next.js. Add environment variables:
- \`NEXT_PUBLIC_SUPABASE_URL\`
- \`NEXT_PUBLIC_SUPABASE_ANON_KEY\`

#### 4. Deploy

Railway automatically builds and deploys.

---

## Deploy to Digital Ocean App Platform

### Step-by-Step

#### 1. Create Digital Ocean Account

1. Go to [digitalocean.com](https://digitalocean.com)
2. Sign up (get $200 free credit)

#### 2. Create New App

1. Click "Create" → "Apps"
2. Connect GitHub account
3. Select goli-map repository
4. Choose branch: main

#### 3. Configure App

\`\`\`
Name: goli-map
Region: Choose closest to users (Singapore for Asia)
Plan: Basic ($5/month) or Pro
Build Command: npm run build
Run Command: npm start
\`\`\`

#### 4. Add Environment Variables

In App settings, add:
- \`NEXT_PUBLIC_SUPABASE_URL\`
- \`NEXT_PUBLIC_SUPABASE_ANON_KEY\`

#### 5. Deploy

Click "Create Resources" and wait for deployment.

---

## Deploy to AWS Amplify

### Step-by-Step

#### 1. Install Amplify CLI

\`\`\`bash
npm install -g @aws-amplify/cli
amplify configure
\`\`\`

#### 2. Initialize Amplify

\`\`\`bash
amplify init
\`\`\`

Follow prompts:
- Project name: goli-map
- Environment: production
- Editor: VS Code
- App type: javascript
- Framework: react
- Source directory: src
- Distribution directory: .next
- Build command: npm run build
- Start command: npm start

#### 3. Add Hosting

\`\`\`bash
amplify add hosting
\`\`\`

Choose:
- Hosting with Amplify Console
- Continuous deployment

#### 4. Connect Repository

\`\`\`bash
amplify publish
\`\`\`

Follow prompts to connect GitHub repository.

#### 5. Add Environment Variables

In AWS Amplify Console:
1. Go to your app
2. Click "Environment variables"
3. Add Supabase credentials

---

## Self-Hosting with Docker

### Create Dockerfile

\`\`\`dockerfile
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
\`\`\`

### Build and Run

\`\`\`bash
# Build image
docker build -t goli-map .

# Run container
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=your_url \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key \
  goli-map
\`\`\`

---

## Environment-Specific Configurations

### Production Checklist

- [ ] Environment variables configured
- [ ] Supabase RLS policies reviewed
- [ ] PWA icons added (192x192, 512x512)
- [ ] favicon.ico in public folder
- [ ] HTTPS enabled (required for PWA)
- [ ] Service worker tested
- [ ] GPS permission tested
- [ ] Error tracking setup (optional)
- [ ] Analytics setup (optional)

### Post-Deployment Testing

1. **Test PWA Installation**
   - Open site in Chrome mobile
   - Look for "Add to Home Screen" prompt
   - Install and test standalone mode

2. **Test Offline Mode**
   - Load the site
   - Turn off internet
   - Refresh page
   - Should show offline page or cached content

3. **Test GPS**
   - Allow location permission
   - Map should center on current location

4. **Test Adding Report**
   - Click "Add Report"
   - Click on map
   - Fill form and submit
   - New marker should appear

5. **Test on Mobile**
   - Touch interactions
   - Modal on small screens
   - GPS detection
   - Performance

---

## Domain Configuration

### Using Custom Domain

After deployment, configure your domain:

#### DNS Records (Example for Vercel)

\`\`\`
Type: A
Name: @
Value: 76.76.19.19

Type: CNAME  
Name: www
Value: cname.vercel-dns.com
\`\`\`

#### SSL Certificate

Most platforms automatically provision SSL certificates:
- Vercel: Automatic (Let's Encrypt)
- Netlify: Automatic (Let's Encrypt)
- Cloudflare: Automatic

---

## Monitoring & Analytics

### Recommended Tools

1. **Vercel Analytics** (Built-in)
   - Real user monitoring
   - Web Vitals tracking
   - Free tier available

2. **Google Analytics 4**
   \`\`\`typescript
   // Add to layout.tsx <head>
   <Script src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX" />
   \`\`\`

3. **Sentry** (Error Tracking)
   \`\`\`bash
   npm install @sentry/nextjs
   \`\`\`

4. **Plausible** (Privacy-friendly analytics)
   Simple script tag addition

---

## Troubleshooting Deployment

### Build Fails

**Error: Cannot find module**
\`\`\`bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
\`\`\`

**Error: Type error in build**
- Check TypeScript errors locally
- Run \`npm run build\` before deploying
- Fix all type errors

### Runtime Errors

**"window is not defined"**
- Ensure MapComponent uses \`{ ssr: false }\`
- Check all Leaflet imports are in client components

**Environment variables not working**
- Ensure they start with \`NEXT_PUBLIC_\`
- Restart build after adding variables
- Check spelling exactly matches code

**Service Worker not registering**
- Must be HTTPS or localhost
- Check browser console for errors
- Verify \`sw.js\` in public folder

### Performance Issues

**Slow initial load**
- Enable Vercel Speed Insights
- Check bundle size with \`npm run build\`
- Consider lazy loading more components

**High memory usage**
- Increase Node.js memory limit
- Use \`NODE_OPTIONS=--max_old_space_size=4096\`

---

## Cost Estimates

### Vercel
- Hobby: Free
  - 100 GB bandwidth
  - Unlimited domains
  - Automatic HTTPS
- Pro: $20/month
  - 1 TB bandwidth
  - Advanced analytics

### Netlify
- Starter: Free
  - 100 GB bandwidth
  - 300 build minutes
- Pro: $19/month
  - 400 GB bandwidth

### Railway
- Hobby: $5/month
  - 500 hours runtime
  - Shared CPU
- Developer: $20/month

### Supabase
- Free: $0
  - 500 MB database
  - 1 GB bandwidth
  - 2 GB storage
- Pro: $25/month
  - 8 GB database
  - 50 GB bandwidth

### Total Monthly Cost
- **Development**: $0 (Vercel Free + Supabase Free)
- **Production**: $5-45 (depending on traffic)

---

## Scaling Considerations

### When to Upgrade

- **Traffic > 100K visitors/month**: Upgrade hosting tier
- **Database > 500 MB**: Upgrade Supabase
- **Need better performance**: Add CDN (Cloudflare)

### Performance Optimizations

1. **Image Optimization**
   - Use Next.js Image component
   - Lazy load markers

2. **Database Optimization**
   - Add more indexes
   - Use connection pooling
   - Enable read replicas

3. **Caching**
   - Use ISR (Incremental Static Regeneration)
   - Cache API responses
   - CDN caching

---

Your Goli-Map is now ready to deploy! 🚀
