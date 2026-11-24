# Exclusively Taxidermy: Credentials Setup Guide

This guide is for the person setting up the **Supabase** (database and logins) and **Cloudinary** (photo hosting) accounts for the Exclusively Taxidermy website. No coding is needed. You will create two free accounts, copy a few values, and send them back securely.

**Time needed:** about 20 minutes.
**You will send back:** 6 values (listed in the template at the end).

> **Security first.** Two of the values are secrets (they work like passwords).
> - Do **not** send them by email, WhatsApp, Slack or screenshots in a group chat.
> - Use a password manager's share feature (1Password, Bitwarden), or a one-time secret link such as onetimesecret.com, or hand them over in person or on a call.
> - Treat anything marked **SECRET** as a password: don't post it anywhere public.

---

## Recommended: invite the developer with full access

The simplest way is to **invite the developer to your accounts**. They then create the project, set up the database and copy every key themselves. Nothing secret has to be sent to anyone, and you can remove their access whenever you like.

If you do this, you only need to create the two accounts (Part 1.1 step 1 and Part 2.1) and send the invitations below. You can skip the rest of this guide.

**Supabase** (invite as **Owner**, the highest role)
1. Sign in at **https://supabase.com/dashboard**. If you have no organization yet, create one when asked (any name, for example "Exclusively Taxidermy"; the free plan is fine).
2. Open your **organization** (top-left menu), then **Team** (sometimes **Organization settings → Team**), then **Invite member**.
3. Enter the developer's email: `<DEVELOPER EMAIL, ask them for it>`.
4. Choose the role **Owner**, then click **Invite**.

Why Owner: it is the highest Supabase role. It can create projects, manage the database, auth and API keys, and manage organization settings. Administrator is slightly lower and is also enough to create and manage projects. If you prefer to keep control of billing and organization deletion, choose **Administrator** instead. You remain the Owner either way, and the developer does not get your payment card details.

**Cloudinary** (invite as **Master admin**, the highest role)
1. Sign in at **https://console.cloudinary.com**.
2. Go to **Settings (gear icon) → Users**, then **Add User** (also called *Invite user*).
3. Enter the same email, choose **Master admin**, then send the invite.

The developer accepts both invitations by email. To end their access later, return to the same pages and remove them. After setup is finished, it is a good idea to downgrade or remove the developer's role.

---

## If you prefer to send the keys instead

Follow Parts 1 to 3 below.

---

## Part 1: Supabase (database and admin login)

### 1.1 Create the account and project
1. Go to **https://supabase.com** and click **Start your project**. Sign up (GitHub or email).
2. Click **New project**.
3. Fill in:
   - **Name:** `exclusively-taxidermy`
   - **Database password:** click **Generate a password**, then save it in your password manager. You will not need to send it unless asked.
   - **Region:** choose the one closest to the customers. If unsure, pick the closest to the business owner.
4. Click **Create new project** and wait 1 to 2 minutes until it finishes setting up.

### 1.2 Copy the Project URL and the Publishable key
1. In the left sidebar, open **Project Settings** (gear icon), then **API Keys**. In some versions it is under **Settings → API**.
2. Copy these two values:

| What to copy | Where to find it | Looks like |
|---|---|---|
| **Project URL** | Project Settings → API (or Data API) | `https://abcdefghijkl.supabase.co` |
| **Publishable key** | Project Settings → API Keys, labelled *Publishable key* | `sb_publishable_xxxxxxxx…` |

If your screen shows an older layout with an **anon / public** key instead of a *Publishable key*, copy the **anon public** key. Either one works.

Both of these are safe to share normally, since they are designed to be visible in the website. They are still best sent together with the secrets below.

### 1.3 Copy the Secret key (SECRET)
1. On the same **API Keys** page, find the **Secret key** (starts with `sb_secret_…`). On older layouts it is the **service_role** key under *Project API keys*.
2. Click **Reveal**, then copy it.

| What to copy | Looks like |
|---|---|
| **Secret key / service_role key (SECRET)** | `sb_secret_xxxxxxxx…` (or a long `eyJ…` string) |

This key has full access to the database. Send it only over a secure channel (see the security note above).

### 1.4 Turn off public sign-ups (important)
So that strangers cannot create accounts on the admin dashboard:
1. Go to **Authentication → Sign In / Providers** (or **Providers → Email**).
2. Turn **OFF** the option **Allow new users to sign up**.
3. Click **Save**.

### 1.5 (Optional) Set up the database tables yourself
The developer can do this. If you are comfortable, you can also do it from the browser:
1. Open **SQL Editor** in the left sidebar and click **New query**.
2. The developer will send you two files: `20261124000000_initial_schema.sql` and `20261125000000_cloudinary_and_site_settings.sql`.
3. Paste the contents of the **first** file, click **Run**, and wait for "Success". Then do the same with the **second** file, in that order.

If you skip this step, the developer will do it with the credentials above.

---

## Part 2: Cloudinary (photo hosting)

### 2.1 Create the account
1. Go to **https://cloudinary.com** and click **Sign up for free**.
2. Sign up with email or Google. When asked what you are building, any answer works (for example "Image management for a website").
3. Confirm your email if asked.

### 2.2 Copy the Cloud name
1. After signing in, you land on the **Console / Dashboard**. Look for **Product Environment Credentials**, or open **Settings** (gear icon) → **API Keys**.
2. Copy the **Cloud name**.

| What to copy | Looks like |
|---|---|
| **Cloud name** | `dxyz12abc`, a short lowercase name, **not** your email or account name |

### 2.3 Create an API key and secret
1. Go to **Settings (gear icon) → API Keys**.
2. If a key already exists, you can use it. Otherwise click **Generate New API Key**.
3. Copy these:

| What to copy | Looks like |
|---|---|
| **API Key** | A number with 15 digits, such as `123456789012345` |
| **API Secret (SECRET)** | A string of about 27 letters and numbers, shown after clicking the eye icon or **Reveal** |

### 2.4 Check that your account is a normal (non-restricted) one
The website uploads photos from the admin dashboard. Make sure:
- You are using the **Programmable Media** product (the default one for images).
- The API key has no restrictions. In **API Keys**, the *Allowed* settings can stay at their defaults.

You do **not** need to create folders or upload presets. The website creates its own folders (`exclusively-taxidermy/products` and `…/categories`) and signs its own uploads.

---

## Part 3: Send the values back

Copy the template below, fill it in, and send it over the **secure channel** agreed above.

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=            <- SECRET
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=                <- SECRET
```

Paste each value directly after the `=` sign with no quotes and no spaces.

### Final checklist
- [ ] Supabase project created and finished setting up
- [ ] Project URL copied
- [ ] Publishable key (or anon key) copied
- [ ] Secret (service_role) key copied
- [ ] "Allow new users to sign up" is turned OFF in Supabase
- [ ] Cloudinary account created
- [ ] Cloud name, API key and API secret copied
- [ ] Values sent over a secure channel (not plain email or group chat)

---

## Troubleshooting

| Problem | What to do |
|---|---|
| Can't find the *Publishable* or *Secret* key in Supabase | Your project may use the older layout. Use the **anon public** key and the **service_role** key from Project Settings → API. |
| The Cloudinary secret shows as `••••••` | Click the eye icon, or **Reveal**, next to it. |
| Unsure which Cloudinary name is the *Cloud name* | It is shown at the very top of the Console / Dashboard and on **Settings → API Keys**. It is not your email or username. |
| A secret was pasted somewhere public by mistake | Tell the developer immediately. In Supabase (**Project Settings → API Keys**) or Cloudinary (**Settings → API Keys**) you can generate a new key and delete the old one in a minute. |

If anything on your screen looks different from these steps, send the developer a screenshot **with all keys hidden**, and they will point you to the right place.
