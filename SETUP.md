# One-time setup

After this, videos are made and posted with the laptop off. Never paste a password or token into the Claude chat.

## 1. GitHub (the free robot)
1. Create a free account at https://github.com/signup
2. Create a repository named `palm-leaf-gita`, set to **Public**, with nothing added. Public keeps the robot's running time free and lets Instagram fetch the videos. It shows only the Gita files in this folder: no passwords and none of your other projects.
3. Tell Claude it exists. Claude uploads the files; you approve one GitHub sign-in window.

## 2. Instagram's posting permission
1. Open https://developers.facebook.com/apps, sign in and register as a developer (free).
2. Create an app and choose the Instagram use case ("Manage messaging and content on Instagram", or similar wording).
3. In the app, open Instagram > API setup with Instagram login.
4. Add the account `palmleafgita`, with permission to publish content, and generate an access token. Copy it.

## 3. Hand the token to the robot, not to Claude
1. In the GitHub repository: Settings > Secrets and variables > Actions > New repository secret.
2. Name: `IG_TOKEN`. Value: the token. Save.

## 4. Claude's script writer
Connect GitHub to Claude when Claude asks, so its cloud run can add new scripts to this one repository.

Then tell Claude it is done. It runs a test that makes a video without posting, then posts one, then switches off the laptop task so nothing is posted twice.
