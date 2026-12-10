# Fitness Tracking Application
## Goal
The goal for this application is to allow users to track progress over time by inputting the number of sets, reps and weights they performed for a given exercise.

## Stack
- Docker based
- Next JS frontend with Tail Wind for styling
- FastAPI backend 
- Postgres Database
## Colors
- Primary (Light gray blue): `#F1F6F9`
- Secondary (Navy): `#394867`
- Third (Dark Navy): `#212A3E`
- Forth (Gray blue): `#9BA4B5`
## Features
### Accounts
Users need to be able to create account, as well as set the units that they prefer to use. Units may be updated in the future by going to their profile settings.
### Main Page
The main page will display rows of cards representing exercises. An exercise card will contain the name, and a small chart showing the users progress over time. A search bar will be present above the cards, which users will use to filter cards based on name or tags.
### Exercise
Users need to be able to record what exercises they perform. A exercise will need to have a name, and optionally tags that can be used to search when a users goes to enter their progress.
When viewing an exercise page, the user will be displayed a chart showing their progress over time. This chart will show both weight as well as reps. The user will have the ability to to change what is displayed on the chart. On the left, a navigation bar that contains a list of exercise cards, similar to the same that is shown on the main screen. This navigation bar will need to expand and shrink such that if a user is on a device with a small screen, it doesn't block everything. Bellow the chart, there is to be a table with pagination, allowing the user to look at their progress in a tabular form. By default, the table will show the last 10 records. Slightly above the table is a button that when clicked opens a modal, and allows the user to a new record. The data displayed in the table and chart will update when data is added/edited.
### Exercise Records
A record contains a date the user performed the exercise, as well as the weights they used. Since each set may not use the same reps or weights, the user will have the option to specify the number of reps they did, and if they used the same weights. If they did not use the same weights, then fields for each set will appear. 
As a part of this record, the units requested set in the profile will be recorded along with the entry. If a user changes their units, the units will only be updated at the time of rendering.

# Build Phases
1. Frontend setup: Create the directory structure, and a single page with the provided colors. 
2. Create make command to start and stop the frontend app using a docker container.
3. Setup backend: Create directory structure, with a simple health status endpoint.
4. Create make command to start and stop the backend using a docker container.
5. Add a postgresql container to the docker compose. Create make scripts to run Alembic migrations.
6. Create User profile database entry. Ensure we are tracking the units the user wishes to record their progress with.
7. Create login page in the frontend application. After successful login, present a WIP page, which we will come back to later.
8. Create user profile creation page for new users. Once created, redirect to the WIP page.
9. Create new database model for exercises. Users will create an exercise, and add tags to them, which will be used to search in the future. Create API endpoints so that users can view all their exercises, and create exercises. Do not implement search yet.
10. In the frontend, replacing the WIP page, create a page where we will display cards of exercises that the user is tracking. Each card should contain the title of the exercise, and a small graph showing the progress they've made with weights. Create a pop up modal for users to create new exercises, and submit them to the backend.
11. Create a exercise record model, weight unit, storing the weight, and number of reps a user did. Create API endpoints to submit a form for exercise records, and another endpoint to retrieve the records for a given exercise.
12. Create the frontend page for viewing exercise records for a given exercise. This page needs to have a graph showing the user's progress. This page also needs a modal form so that new records can be submitted. Use a line graph to show both number of reps and weight. There will also be a table containing the user's history.
