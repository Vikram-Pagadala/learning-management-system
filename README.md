# Learning Studio — Learning Management System

A responsive, browser-only LMS demonstration built with HTML, CSS and JavaScript. It uses a fictional learner and course directory and stores demo enrollments in local browser storage. No server, framework, authentication, or external tracking is used.

## Features

- Dashboard: learner, course, enrollment and completion metrics.
- Course catalog and learner directory.
- Enrollment workflow rejects duplicate and invalid combinations.
- Individual lesson checklists update course progress and dashboard counts.
- Registry filtering and convenient access to selected enrollments.
- Local persistence and a confirmed reset to the sample dataset.
- Responsive design and semantic forms, keyboard controls, visible focus, and status messages.

## Try locally

Start a local static server from this directory:

```sh
python -m http.server 8000
```

Open http://localhost:8000/ in a browser. No build step or npm installation is required. Use Learning Studio's enrollment form to add a learner to a course, tick lesson boxes, and observe the metrics. Refresh to verify persistence; use **Reset demo** to return to the fictional initial dataset. If local storage is unavailable, changes persist only for the current page session.

## Architecture

```mermaid
flowchart LR
    A["Accessible dashboard and forms"] --> B["App controller"]
    B --> C["Pure domain model"]
    C --> B
    B --> D[("Browser local storage")]
```

`index.html` is the static entry point; `styles.css` styles the pages; `model.js` contains validated immutable state transitions; `app.js` renders and persists the demo; `tests.test.js` exercises model logic.

## Development

Use Node.js 20+ and run:

```sh
node --test tests.test.js
```

For deployment, configure GitHub Pages to serve the root of the default branch. All application links are relative, so it works under a repository subpath.

## Scope and limitations

This is an original educational reference prototype, not an LMS for real academic records. It does not provide backend storage, user accounts, access control, certificates, actual educational content or multi-user synchronization. The browser's local storage is not encrypted and should contain only demo records. All sample names and progress values are fictional.

Feedback and feature ideas are welcome in GitHub Discussions. Actual bugs can be reported using Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Ideas for future enhancements include import validation, accessibility testing, richer analytics and offline documentation.

## License

MIT — see [LICENSE](LICENSE).
