# 13: Publish at fold.lagena.co.za

Spec: `.scratch/paper-jet-tutorial/spec.md`, which left open where to publish.

**What to build:** The page is live at https://fold.lagena.co.za, and the Fold tile on https://www.lagena.co.za/lab/ opens it.

**Blocked by:** nothing. It can go live with the Jets that are finished, as unfinished ones are not shown.

**Status:** ready-for-human

- [x] The repo publishes only the page, from `main`, once it has a deployment token
- [ ] The rights position is checked again, as the spec asks before publishing widely. The page belongs to a business site, and
      Fold'N Fly's terms allow personal, non-commercial use only (see `docs/research/paper-jets.md`)
- [ ] In the Azure portal, a Static Web App named `lagena-fold`: Free plan, deployment source **Other**, so that Azure does not add
      a second workflow
- [ ] Its token (Overview > Manage deployment token) is saved in this repo under Settings > Secrets and variables > Actions, as
      `AZURE_STATIC_WEB_APPS_API_TOKEN`
- [ ] The Publish workflow is run by hand, and the page works at the `azurestaticapps.net` address Azure gave it
- [ ] In the DNS for lagena.co.za (GoDaddy), a CNAME record: host `fold`, value that `azurestaticapps.net` address without `https://`
- [ ] In the Static Web App, Custom domains > Add > Custom domain on other DNS: `fold.lagena.co.za`, type CNAME
- [ ] https://fold.lagena.co.za opens the page, with a padlock
- [ ] Last, the Fold tile links to it and no longer says "Coming soon". That is in the `lagena_web` repo, `src/pages/lab.astro`
