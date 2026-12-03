# Journal editing

Use Pages CMS with an authorized GitHub account and select `qasimk2120/heavenandnature`, branch `master`. In Blog posts, create or edit a post. Give it a title, search description, date, author and article text; optionally add a cover image and its description. Turn off Draft to publish, then save. A GitHub Actions build publishes the change and adds the article to the sitemap. A date is for display, not scheduled publication: turning off Draft publishes on the next successful build even for a future date.

To unpublish, turn Draft on and save; to delete, delete the entry in Pages CMS. The next successful build removes its page and sitemap entry. Changing a filename changes the URL; create a redirect separately if an existing URL must remain available. Git history retains old versions. This is a public repository: draft files, deleted content in history, and uploaded images can be publicly accessible, so never put private or sensitive material in the repository.

The build has no dependency on Pages CMS availability: articles are Markdown files in `src/content/blog`. Images uploaded through the editor are in `assets/blog`. Editors need GitHub access and the Pages CMS app must be authorized for this repository. No GitHub credentials belong in site files. A successful build is required before changes appear on the live website.
