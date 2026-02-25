# Email Confirmation সমস্যা সমাধান

## সমস্যা

Account তৈরি করার পর login করার সময় **"Invalid login credentials"** error আসছে।

## কারণ

Supabase-এ ডিফল্টভাবে **Email Confirmation** চালু থাকে। নতুন account তৈরি করার পর:
1. Supabase একটি verification email পাঠায়
2. Email-এ থাকা link-এ click করে verify না করা পর্যন্ত login করা যায় না
3. Email verify না করলে "Invalid login credentials" error আসে

## সমাধান (দুটি উপায়)

### উপায় ১: Email Verify করুন (Production-এর জন্য recommended)

1. আপনার email inbox চেক করুন (যে email দিয়ে sign up করেছেন)
2. Supabase থেকে আসা verification email খুলুন
   - Subject হতে পারে: "Confirm Your Email" বা "Verify Your Email"
3. Email-এ থাকা **"Confirm your email"** link-এ click করুন
4. Email verify হয়ে গেলে আবার login করুন

**Note:** যদি email না পান:
- Spam/Junk folder চেক করুন
- অপেক্ষা করুন (কখনও কখনও 5-10 মিনিট লাগতে পারে)

### উপায় ২: Email Confirmation বন্ধ করুন (Development-এর জন্য)

⚠️ **সতর্কতা:** এই পদ্ধতিতে email verify ছাড়াই যে কেউ login করতে পারবে। শুধুমাত্র development/testing-এর জন্য ব্যবহার করুন।

#### ধাপসমূহ:

1. **Supabase Dashboard খুলুন**
   - [https://supabase.com/dashboard](https://supabase.com/dashboard) এ যান
   - আপনার project select করুন

2. **Authentication Settings-এ যান**
   - বাম পাশের menu থেকে **Authentication** ক্লিক করুন
   - তারপর **Providers** ক্লিক করুন

3. **Email Provider Configure করুন**
   - Provider list-এ **Email** খুঁজুন
   - Email-এর পাশে থাকা **Configure/Edit** icon-এ click করুন

4. **Confirm Email বন্ধ করুন**
   - **"Confirm email"** অপশন খুঁজুন
   - এটি **disabled/off** করুন (toggle switch বা checkbox)
   - **Save** করুন

5. **পুরোনো users delete করুন (Optional)**
   - **Authentication** → **Users** এ যান
   - পুরোনো unverified users delete করুন
   - নতুন করে account তৈরি করুন

## কোড পরিবর্তন (আমি ইতিমধ্যে করে দিয়েছি)

এখন application এ আরও clear message দেখানো হবে:

### Sign Up করার সময়:
- যদি email confirmation চালু থাকে: **"Account created! Please check your email and click the verification link before signing in."**
- যদি email confirmation বন্ধ থাকে: **"Account created successfully! You can now sign in."**

### Login করার সময় (যদি email verify না করা হয়):
- **"Invalid email or password. If you just signed up, please verify your email first."**

## Test করার জন্য

1. Development এর জন্য উপায় ২ follow করে email confirmation বন্ধ করুন
2. নতুন account তৈরি করুন
3. সরাসরি login করতে পারবেন

## Production এর জন্য

Production-এ অবশ্যই email confirmation চালু রাখুন। এটি security-এর জন্য গুরুত্বপূর্ণ:
- Fake email দিয়ে account তৈরি বন্ধ করে
- Email ownership verify করে
- Spam registration prevent করে

## Additional Notes

### Email Provider সঠিকভাবে configured আছে কিনা check করুন:

1. **Supabase Dashboard** → **Settings** → **Authentication**
2. **SMTP Settings** check করুন
3. Test email পাঠিয়ে দেখুন

### Email না আসলে:

#### Option 1: Custom SMTP Setup করুন
- Gmail, SendGrid, AWS SES, or Mailgun ব্যবহার করুন
- SMTP credentials configure করুন

#### Option 2: Magic Link ব্যবহার করুন
- Password-less authentication
- শুধু email দিয়ে login করা যায়

## সাহায্যের জন্য

যদি এখনও সমস্যা হয়:
1. Supabase Dashboard-এ **Logs** check করুন
2. Browser Console-এ error message দেখুন
3. Network tab-এ API response check করুন
