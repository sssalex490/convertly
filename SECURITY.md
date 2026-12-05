# Security policy

## Design guarantees

- Files are processed **in the browser**. There is no server-side file handling and no upload endpoint.
- A strict Content-Security-Policy (`connect-src 'self'`) stops the page from talking to other origins.
- The service worker caches only the app's own static assets and pages, never user files or outputs.
- No analytics, advertising or third-party scripts.

If you find a way to break any of these, that is a security issue.

## Reporting a vulnerability

Please **do not** open a public issue. Use GitHub's private
["Report a vulnerability"](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
feature on the repository's *Security* tab. Include the affected version or commit, steps to reproduce,
and the impact. We aim to acknowledge reports within 7 days.

## Supported versions

Only the latest commit on `main` and the most recent release receive fixes.

## Scope notes

Out of scope: issues that need a malicious browser extension or a compromised device, and denial of
service from deliberately enormous files on the user's own device (limits exist but device memory varies).
