Dharaneedharan A | Portfolio

Personal portfolio website of Dharaneedharan A, a first-year Artificial Intelligence and Data Science student at KPR Institute of Engineering and Technology, Coimbatore. It is built with plain HTML, CSS and JavaScript, with no frameworks and no build step.

Live site: add your link here after deploying (for example https://dharaneed398-blip.github.io/<repo-name>/)

Features
3D home page: dots gather into the name and photo, then the scene tilts in 3D with the mouse or touch.
About: quick facts and clickable skills. Tap a skill to see what it is and where it is used. Skills can be filtered by category.
Certificates: 24 certificates, hackathons, workshops and community work. Filter by category, open any certificate in a viewer and download it.
Projects: screenshots, feature lists and live links for each project, plus a working Smart Classroom demo.
Documents: a private vault for personal papers (and family members' papers), locked with a PIN, with a shortcut to DigiLocker.
Portfolio assistant: a built-in assistant that answers questions about the projects, skills, certificates, resume and contact details.
Resume: one-page PDF, downloadable from the home page.
Owner mode: add certificates, projects and skills, change the photo and resume, edit social links, then export the updated files.
Responsive layout for phones, tablets and desktops.
Projects
Project	What it is	Link
ExamPrep Hub	Adaptive exam practice platform with mock tests and mistake review	Open
NER-Connect AI	Smart logistics and accessibility platform for the North Eastern Region (SIH 2026 internal hackathon)	Open
Smart Agro Motor	Farm command centre web app to monitor irrigation and protect a borewell motor (demo mode, simulated data)	Open
Smart Classroom Power Saver	IoT concept that switches lights and fans based on room occupancy, with a browser demo	On the Projects page
Tech
HTML, CSS, JavaScript
Canvas for the particle effect, CSS 3D transforms for the tilt
Web Crypto (AES-GCM, PBKDF2) and IndexedDB for the Documents vault
JSZip from a CDN, loaded only when exporting edits
Folder structure
.
├── index.html                 page structure
├── style.css                  all styles
├── script.js                  pages, 3D hero, assistant, owner mode, vault
├── data.js                    skills, certificates, projects, social links
├── photo.jpg                  profile photo
├── photo-cutout.webp          photo with transparent background (home page)
├── Dharaneedharan_A_Resume.pdf
├── certs/                     certificate images and PDFs
└── projects/                  project screenshots
Run locally
Open the folder in VS Code.
Install the Live Server extension.
Right-click index.html and choose Open with Live Server.

Open it through Live Server (or any local server) rather than double-clicking the file. Some browsers block the photo particle effect on file:// pages.

Deploy

GitHub Pages

Upload every file and folder in this project to the repository root.
Go to Settings, Pages, choose branch main and folder / (root), then save.
The site appears at https://<username>.github.io/<repo-name>/ after a minute or two.

Netlify

Drag the project folder onto app.netlify.com/drop.

Update the content
Open the site and click Owner mode (edit) at the bottom of the page (or add #edit to the address).
Use the + tiles on the Certificates and Projects pages, Add skill on the About page, and Change photo, Change resume and Edit social links on the Home page.
Click Export files for GitHub. Extract the zip, upload its contents to the repository and replace data.js.

Edits are stored in the browser until they are exported and uploaded.

Privacy
The Documents vault is encrypted with your PIN and kept only in your own browser. It is never part of this repository or the export.
Certificates that contained personal ID numbers have those details hidden.
Contact
LinkedIn: dharaneedharan-a
Instagram: dj_am_dhranee_dharan_008
GitHub: dharaneed398-blip
Email: dharaneed398@gmail.com
