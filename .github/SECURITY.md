# Security policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems.

Report them privately through GitHub instead: go to the **Security** tab of this repository and choose **Report a vulnerability** ([direct link](https://github.com/sreeram12/Valayam/security/advisories/new)).

Please include what you found, how to reproduce it, and what an attacker could do with it. You'll get a reply as soon as possible.

## Scope

Valayam is a static web app with no backend and no accounts. The most relevant reports are about:

- the deployed site at https://valayam.vercel.app (for example, script injection or unsafe headers);
- data the app sends to third-party services;
- secrets or personal data accidentally committed to this repository.

Only the latest version on `main` is supported.
