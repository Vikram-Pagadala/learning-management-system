# CourseNest — Learning Management System

![CourseNest logo](logo.svg)

A responsive, browser-only LMS demonstration built with HTML, CSS and JavaScript. It uses a sample learner and course directory and stores demo enrollments in local browser storage. No server, framework, authentication, or external tracking is used.

[Feature guide and walkthrough](GUIDE.md) · First visit opens the Quick guide; reopen from the workspace any time.

## Features

- Dashboard: learner, course, enrollment and completion metrics.
- Course catalog and learner directory.
- Enrollment workflow rejects duplicate and invalid combinations.
- Individual lesson checklists update course progress and dashboard counts.
- Registry filtering and convenient access to selected enrollments.
- Local persistence and a confirmed reset to the sample dataset.
- Responsive design and semantic forms, keyboard controls, visible focus, and status messages.

## Ten core workflows

| Workflow | Implemented action |
|---|---|
| Dashboard | Aggregate learner/course and completion metrics |
| Course catalog | Browse four synthetic course outlines |
| Learner directory | Browse sample learners and their study tracks |
| Enroll learners | Create validated unique enrollments |
| Lesson completion | Toggle lessons and update progress, including reopening |
| Knowledge checks | Submit three fixed practice questions per course for instant scoring and answers |
| Quiz results | Review prior attempts and scores in local history |
| Study plans | Schedule recurring 7/14/30-day sessions; manually record due study and update next date |
| Enrollment registry | Search learners/courses and open their enrollment |
| Learning reports | Export filtered progress and quiz summary CSV, review activity history |

Secondary features include a confirmed demo reset, local storage and corrupt-state handling. Existing v1 enrollment records migrate on load without data loss; quiz attempts and new activity start empty. Study schedules do not send reminders or run in the background. Recording a due session advances the next study date by the selected interval from the current UTC date, skipping missed occurrences. Quiz answers are public in source and are illustrative, not credentialed exams.

## Try locally

Start a local static server from this directory:

```sh
python -m http.server 8000
```

Open http://localhost:8000/ in a browser. No build step or npm installation is required. Use CourseNest's enrollment form to add a learner to a course, tick lesson boxes, and observe the metrics. Refresh to verify persistence; use **Reset demo** to return to the sample initial dataset. If local storage is unavailable, changes persist only for the current page session.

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
node --test tests.test.js walkthrough.test.mjs
```

For deployment, configure GitHub Pages to serve the root of the default branch. All application links are relative, so it works under a repository subpath.

## Scope and limitations

This is an original educational reference prototype, not an LMS for real academic records. It does not provide backend storage, user accounts, access control, certificates, a full course-content library or multi-user synchronization. Basic practice questions are local and not secure examinations. The browser's local storage is not encrypted and should contain only demo records. All names and progress values are sample data.

Feedback and feature ideas are welcome in GitHub Discussions. Actual bugs can be reported using Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Future enhancements could include import validation, accessibility test automation, richer analytics and offline documentation.

## License

MIT — see [LICENSE](LICENSE).

## Dashboard analytics

Dashboard charts show the sample enrollment journey, course enrollment mix, and completed versus remaining assigned lessons. Enrollment and lesson changes are reflected immediately. The Share ideas on GitHub link opens the repository Discussions page.


## Workspace entry and responsive navigation

Open the homepage and use the public workspace account: `admin@coursenest.com` with `Admin#9999` (or select **Fill account details**), then select **Open sample workspace →**. The home screen opens the existing interactive dashboard and its workflow guide; **Sign out** closes this local interface. This is not server-side authentication, an authorization boundary, or suitable for private information. The source and account are public, and records remain in browser storage; do not enter real personal information.

Use the workflow cards to move between core operations and the illustrative location map. The appointment planner can schedule or cancel a local learning session, rejecting past dates and overlapping time slots. It does not notify or book a real mentor.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (integer paise).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.


## Reports & exports
Open Reports and find **Reports & exports**. Choose Report type, Status, and From/To dates where the records contain dates; date-less reports display an explanation instead. **Reset filters** restores all matching rows, **Export filtered CSV** downloads only the displayed report rows (spreadsheet-safe text, explicit currency units where applicable), and **Print / Save as PDF** opens the browser print dialog for the selected report, not the workspace. Reports read current browser-local sample data without changing records.
