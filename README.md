# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

---

## Paystack integration (server + frontend)

This project includes two Supabase Edge Functions to support Paystack payments:

- `paystack-init` — initializes a Paystack transaction and returns the `authorization_url`.
- `paystack-verify` — verifies the Paystack transaction and updates `orders` rows using the Supabase service role key.

Setup steps:

1. Add the following secrets to your Supabase project (or set as environment variables when testing locally):
	- `PAYSTACK_SECRET_KEY` — your Paystack secret key
	- `SUPABASE_SERVICE_KEY` — your Supabase service role key
	- `SITE_URL` — (optional) your site base URL (defaults to http://localhost:5173)

2. Deploy functions:
	- Install and login to the Supabase CLI
	- Run `supabase functions deploy paystack-init` and `supabase functions deploy paystack-verify`

3. Configure the frontend (already wired to use `<project>.functions.supabase.co`). During checkout, the app will POST to `https://<project>.functions.supabase.co/paystack-init` and redirect the user to Paystack. When Paystack redirects back, the app posts the `reference` to `paystack-verify` which updates orders.

Security notes:

- The Paystack secret key must never be exposed to the browser — that's why verification and initialization are done server-side in Edge Functions.
- The `paystack-verify` function uses the Supabase service role key to update orders securely.

