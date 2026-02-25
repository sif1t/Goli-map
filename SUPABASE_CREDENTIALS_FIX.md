# "Database error querying schema" Error Fix (বাংলা গাইড)

## 🔴 বর্তমান সমস্যা

Login করার সময় error আসছে:
```
Sign in error: Error [AuthApiError]: Database error querying schema
status: 500
code: 'unexpected_failure'
```

এর মানে হচ্ছে **Supabase database এর সাথে connection হচ্ছে না**।

---

## ✅ দ্রুততম সমাধান (২ মিনিট)

### Step 1: Connection Test করুন

Terminal এ এই command run করুন:

```powershell
node test-supabase-connection.js
```

এটি বলে দেবে কোথায় সমস্যা আছে।

### Step 2: Supabase Credentials যাচাই করুন

1. **Supabase Dashboard খুলুন**: https://supabase.com/dashboard

2. আপনার project select করুন

3. **Settings** (⚙️) → **API** এ যান

4. দুটি জিনিস copy করুন:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJ...` দিয়ে শুরু হয় (অনেক লম্বা)

### Step 3: .env.local Update করুন

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Step 4: Dev Server Restart করুন

```powershell
npm run dev
```

---

## 🔍 সম্ভাব্য কারণ

1. **URL এ typo আছে** - Exact URL verify করুন
2. **Project paused** - Dashboard এ "Resume" করুন
3. **Wrong credentials** - New key copy করুন
4. **Network issue** - VPN বন্ধ করে try করুন

---

## 💡 এখনো সমস্যা?

`node test-supabase-connection.js` এর output পাঠান!
