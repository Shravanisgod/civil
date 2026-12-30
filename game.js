
const WEEKLY_LIMIT = 7;

let earnedHours = 0;
let usedHours = 0;

const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

// BUILD WEEKLY SCHEDULE

function buildSchedule() {
    const container = document.getElementById("scheduleRows");

    container.innerHTML = days.map(day => `
        <div class="schedule-row">
            <span>${day}</span>
            <span>⌘  2 hours</span>
            <span>◈  1 hour earned</span>
        </div>
    `).join("");
}

// GAMING TRACKER

function updateTracker() {
    const available = earnedHours - usedHours;
    const percentage = (earnedHours / WEEKLY_LIMIT) * 100;

    document.getElementById("availableHours").textContent = available;
    document.getElementById("earnedHours").textContent = earnedHours + " hrs";
    document.getElementById("usedHours").textContent = usedHours + " hrs";
    document.getElementById("remainingHours").textContent = available + " hrs";

    document.getElementById("progressFill").style.width =
        percentage + "%";

    document.getElementById("usedLabel").textContent =
        usedHours + " hours used";

    document.getElementById("earnedLabel").textContent =
        earnedHours + " of 7 earned";

    const message = document.getElementById("trackerMessage");

    if (earnedHours === 0) {
        message.textContent = "Earn your first hour to get started.";
    } else if (earnedHours === WEEKLY_LIMIT && usedHours === earnedHours) {
        message.textContent = "You have used your full weekly allowance.";
    } else if (available === 0) {
        message.textContent = "You have earned all your hours and used them.";
    } else {
        message.textContent =
            "You have " + available + " gaming " +
            (available === 1 ? "hour" : "hours") + " available.";
    }

    document.getElementById("earnButton").disabled =
        earnedHours >= WEEKLY_LIMIT;

    document.getElementById("useButton").disabled =
        available <= 0;
}

// EARN AN HOUR

function earnHour() {
    if (earnedHours >= WEEKLY_LIMIT) {
        document.getElementById("trackerMessage").textContent =
            "You have reached the 7-hour weekly limit.";
        return;
    }

    earnedHours++;
    updateTracker();
}

// USE AN HOUR

function useHour() {
    if (earnedHours - usedHours <= 0) {
        document.getElementById("trackerMessage").textContent =
            "You do not have any available gaming time.";
        return;
    }

    usedHours++;
    updateTracker();
}

// RESET WEEK

function resetWeek() {
    earnedHours = 0;
    usedHours = 0;
    updateTracker();
}

// CHECKLIST

function updateChecklist() {
    const checkboxes = document.querySelectorAll(
        '#checklist input[type="checkbox"]'
    );

    const completed = [...checkboxes].filter(box => box.checked).length;
    const total = checkboxes.length;

    document.getElementById("checkCount").textContent =
        `${completed} / ${total}`;

    document.getElementById("checkProgress").style.width =
        (completed / total * 100) + "%";
}

// COPY AGREEMENT

async function copyAgreement() {
    const agreement = `PERSONAL DEVELOPMENT PLAN

CODING
2 hours every day.
14 hours each week.

GAMING
1 hour earned each day.
7 hours maximum each week.
Unused hours can be saved for another day within the same week.

RESPONSIBILITIES
Schoolwork and household responsibilities come first.
Grades and responsibilities must stay on track.

TRIAL
We will test this arrangement for 30 days and review the results together.

GOAL
Create a balance between learning, responsibility, and recreation.`;

    const message = document.getElementById("copyMessage");

    try {
        await navigator.clipboard.writeText(agreement);
        message.textContent = "✓ Agreement copied successfully!";
    } catch {
        message.textContent =
            "Copy is unavailable here. You can select and copy the agreement manually.";
    }
}

// BUTTONS

document.getElementById("earnButton").addEventListener("click", earnHour);
document.getElementById("useButton").addEventListener("click", useHour);
document.getElementById("resetButton").addEventListener("click", resetWeek);

document.getElementById("printButton").addEventListener("click", () => {
    window.print();
});

document.getElementById("copyButton").addEventListener("click", copyAgreement);

document.querySelectorAll('#checklist input[type="checkbox"]').forEach(box => {
    box.addEventListener("change", updateChecklist);
});

// INITIALIZE

buildSchedule();
updateTracker();
updateChecklist();
