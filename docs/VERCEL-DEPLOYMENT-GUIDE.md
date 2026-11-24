# Exclusively Taxidermy: Vercel Deployment Guide

This guide takes the website from the GitHub repository to a live site on Vercel, and shows how to give the developer access. No coding is needed. Allow about 30 minutes.

**Repository:** `https://github.com/samiaali128/exclusively-frontend` (branch `main`)

**You need first:**
- The Supabase and Cloudinary accounts, set up as in `CREDENTIALS-GUIDE.md`.
- The six values from that guide (see Step 3).
- Access to the GitHub repository above (ask the owner to invite you, or to give it to the Vercel account owner).
- The business's domain name, if the site should go live on it (optional at first).

> **Use a paid Vercel plan (Pro).** Vercel's free *Hobby* plan is for personal, non-commercial projects only. This is a business website, so it must run on a **Pro** team. Pro is billed per team member, so keep the team small.

---

## Step 1: Create the Vercel account and team

1. Go to **https://vercel.com/signup** and sign up. Signing in **with GitHub** is easiest, because it links your repositories.
2. When asked for a team name, enter `Exclusively Taxidermy`. If you are not asked, create one via the team switcher (top-left) → **Create Team**.
3. Upgrade the team to **Pro**: **Settings → Billing → Upgrade to Pro**. Add the payment details.

## Step 2: Import the repository

1. In the Vercel dashboard, click **Add New… → Project**.
2. Under **Import Git Repository**, find `exclusively-frontend` and click **Import**.
   - If it isn't listed, click **Adjust GitHub App Permissions** (or **Install** for the GitHub account that owns the repo), and allow access to that repository. A private repository must be explicitly allowed.
3. On the configuration screen:
   - **Framework Preset:** *Next.js* (detected automatically)
   - **Root Directory:** leave as `./`
   - **Build / Output / Install commands:** leave the defaults
4. Don't click **Deploy** yet. First complete Step 3 on this same screen.

## Step 3: Add the environment variables

On the same screen, open **Environment Variables** and add these **six** (paste the name, then the value). Use the values from the credentials guide.

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | The live address with no trailing slash, for example `https://exclusivelytaxidermy.com`. If you don't have a domain yet, use the Vercel address that you get in Step 5 and update it later. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase **Project URL** |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase **Publishable key** (or the older *anon public* key) |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary **Cloud name** |
| `CLOUDINARY_API_KEY` | Cloudinary **API key** |
| `CLOUDINARY_API_SECRET` | Cloudinary **API secret** |

Leave the **Environments** boxes (Production, Preview, Development) all ticked.

**Do NOT add these to Vercel:**
- `SUPABASE_SERVICE_ROLE_KEY`. It is only used on the developer's own computer to create manager accounts, and putting it on a web host would be a security risk.
- `MANAGER_EMAIL` or `MANAGER_PASSWORD`. These are also for the developer's computer only.
- The two optional "Advanced" Cloudinary override lines.

Never put `NEXT_PUBLIC_` in front of the Cloudinary secret or the service-role key.

## Step 4: Deploy

1. Click **Deploy**. The first build takes 2 to 4 minutes.
2. When it succeeds you see a **Congratulations** screen with a preview of the site. Click it to open the site at an address like `exclusively-frontend.vercel.app`.
3. If the build fails, open the failed deployment, click **Build Logs**, and send the last 30 lines to the developer. Do not include any keys that appear in the log.

## Step 5: Tell Supabase the site's address

This is required for the admin login to work on the live site.

1. In Supabase, open **Authentication → URL Configuration**.
2. Set **Site URL** to the live address (the same value as `NEXT_PUBLIC_SITE_URL`).
3. Under **Redirect URLs**, add `https://YOUR-LIVE-ADDRESS/**`. You can also add `https://*-YOUR-TEAM.vercel.app/**` for preview builds, if you want them.
4. Click **Save**.

If `NEXT_PUBLIC_SITE_URL` was a placeholder, update it now: **Vercel → Project → Settings → Environment Variables → edit → Save**, then go to **Deployments**, open the latest one, and click **⋯ → Redeploy**.

## Step 6: Connect the domain (optional but recommended)

1. In Vercel, open the project → **Settings → Domains** → **Add**, and enter the domain (for example `exclusivelytaxidermy.com`).
2. Vercel shows the DNS records to add. Log in to where the domain is registered (for example Hostinger, GoDaddy or Namecheap), open the DNS settings, and add exactly the records Vercel displays (usually an **A** record for `@` and a **CNAME** for `www`).
3. Wait 5 minutes to a few hours. Vercel shows a green tick when it works and issues the HTTPS certificate automatically.
4. Set `NEXT_PUBLIC_SITE_URL` and the Supabase **Site URL** to the final address (Step 5), then redeploy.

## Step 7: Give the developer access

1. In Vercel, switch to your team, then open **Settings → Members** (or the **Team** page).
2. Click **Invite Member**.
3. Enter the developer's email: `<DEVELOPER EMAIL, ask them for it>`.
4. Choose a role:
   - **Owner**: full access, including billing and deleting the team. Choose this only if you want the developer to fully manage the account.
   - **Member**: can deploy, change project settings and environment variables, and add domains, but cannot manage billing or team roles. **Recommended** for the developer.
   - **Developer**: can deploy and work on projects, but cannot see or change environment variables. Not enough for setup.
5. Click **Send Invite**. The developer accepts it by email.

Vercel Pro charges for each extra paid seat, so check the price on the invite screen. To end access later, go back to **Members** and remove them.

**GitHub access:** the developer also needs access to the repository `samiaali128/exclusively-frontend`. The repository owner adds them under **Settings → Collaborators**. Once connected, every push to `main` deploys to the live site automatically, and every other branch gets its own preview address.

## Step 8: Final checks

Open the live site and check each item:

- [ ] Home, Products, About, Contact and Privacy pages load
- [ ] `/admin/login` loads and the manager can sign in
- [ ] Uploading a product photo in the dashboard works, and it shows on the product page
- [ ] **Dashboard → Settings** has the real WhatsApp number, email, phone, address and currency
- [ ] The WhatsApp button opens a chat with the right number
- [ ] `https://YOUR-LIVE-ADDRESS/sitemap.xml` and `/robots.txt` open and show the live address, not `localhost`

---

## Updating the site later

- **Code changes:** the developer pushes to `main` on GitHub and Vercel deploys by itself.
- **Environment variable changes:** edit them in Vercel, then **Redeploy** the latest deployment. Changes only apply to new builds.
- **Product, category and contact changes:** made by the manager in the admin dashboard. They don't need a redeploy.

## Troubleshooting

| Problem | What to do |
|---|---|
| The build fails with a missing variable | Check that all six variables from Step 3 exist and are spelled exactly as shown, with no quotes or spaces. |
| `/admin/login` says the credentials are invalid | The manager account hasn't been created yet. The developer creates it from their computer with `npm run manager:create`. |
| The login redirects somewhere strange | Check the Supabase **Site URL** and **Redirect URLs** (Step 5). |
| Photos upload but don't show | Check `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is the cloud name, not your email or username, then redeploy. |
| The sitemap or share links show `localhost` | `NEXT_PUBLIC_SITE_URL` is missing or wrong. Fix it and redeploy. |
| The repository doesn't appear in the import list | Allow the Vercel GitHub app access to that repository (Step 2). |
