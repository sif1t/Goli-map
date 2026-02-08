# Quick Commands Reference

## Development

\`\`\`bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
\`\`\`

## First Time Setup Checklist

- [ ] Run \`npm install\`
- [ ] Create Supabase project at https://supabase.com
- [ ] Run \`supabase-schema.sql\` in Supabase SQL Editor
- [ ] Copy Supabase URL and Anon Key to \`.env.local\`
- [ ] Add PWA icons to \`public/\` folder (optional)
- [ ] Run \`npm run dev\`
- [ ] Open http://localhost:3000
- [ ] Test adding a report

## Environment Variables Required

\`\`\`
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
\`\`\`

## Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Import to Vercel
3. Add environment variables
4. Deploy

### Other Platforms
- Netlify: Supports Next.js
- Railway: Full stack deployment
- Digital Ocean App Platform

## Useful Links

- Supabase Dashboard: https://supabase.com/dashboard
- Next.js Docs: https://nextjs.org/docs
- Leaflet Docs: https://leafletjs.com/reference.html
- Tailwind CSS: https://tailwindcss.com/docs
