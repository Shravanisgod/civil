
const WEEKLY_LIMIT = 7;

let availableHours = WEEKLY_LIMIT;

function addTime(hours) {
    if (availableHours + hours > WEEKLY_LIMIT) {
        alert("You cannot exceed the 7-hour weekly allowance.");
        return;
    }

    availableHours += hours;
    updateTracker();
}

function useTime(hours) {
    if (availableHours < hours) {
        alert("You do not have enough available gaming time.");
        return;
    }

    availableHours -= hours;
    updateTracker();
}

function resetTime() {
    availableHours = WEEKLY_LIMIT;
    updateTracker();
}

function updateTracker() {
    document.getElementById("balance").textContent =
        availableHours + (availableHours === 1 ? " hour" : " hours");

    document.getElementById("progress").style.width =
        (availableHours / WEEKLY_LIMIT * 100) + "%";

    document.getElementById("balanceText").textContent =
        availableHours === 0
            ? "Your weekly gaming allowance has been used."
            : availableHours + " hours remain available this week.";
}

function buildSchedule() {
    const days = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
    ];

    const container = document.getElementById("schedule");

    container.innerHTML = days.map(day => `
        <div class="schedule-row">
            <span class="day">${day}</span>
            <span class="schedule-tag">
                Coding: <strong>2 hours</strong>
            </span>
            <span class="schedule-tag">
                Gaming: <strong>1 hour earned</strong>
            </span>
        </div>
    `).join("");
}

function copyProposal() {
    const agreement = `GAMING AND CODING AGREEMENT

Coding: 2 hours daily (14 hours weekly).
Gaming: 1 hour earned daily (7 hours weekly maximum).

Unused gaming hours can be saved for another day within the same week.

Schoolwork will ALWAYS come first. Gaming is never a priority, only a priviliage and i will RESPECT that.

We will try this arrangement for 30 days and review the results together.

The goal is to balance learning, responsibility and recreation.`;

    navigator.clipboard.writeText(agreement)
        .then(() => {
            document.getElementById("copyMessage").textContent =
                "Agreement copied successfully.";
        })
        .catch(() => {
            document.getElementById("copyMessage").textContent =
                "Copy was unavailable. Please select and copy the agreement manually.";
        });
}

buildSchedule();
updateTracker();
