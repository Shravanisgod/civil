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
    const unit = availableHours === 1 ? " hour" : " hours";
    document.getElementById("balance").textContent = availableHours + unit;
    document.getElementById("progress").style.width = (availableHours / WEEKLY_LIMIT * 100) + "%";
    document.getElementById("balanceText").textContent = availableHours === 0
        ? "Your weekly gaming allowance has been used."
        : availableHours + unit + " available this week.";
}

function buildSchedule() {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    document.getElementById("schedule").innerHTML = days.map(day => `
        <div class="schedule-row">
            <span class="day">${day}</span>
            <span class="schedule-tag">Coding: <strong>2 hours</strong></span>
            <span class="schedule-tag">Gaming: <strong>1 hour earned</strong></span>
        </div>`).join("");
}

function copyProposal() {
    const agreement = `GAMING AND CODING AGREEMENT

Coding: 2 hours daily (14 hours weekly).
Gaming: 1 hour earned daily (7 hours weekly maximum).

Unused gaming hours can be saved for another day within the same week.

Schoolwork will ALWAYS come first. Gaming is never a priority, only a privilege, and I will RESPECT that.

We will try this arrangement for 30 days and review the results together.

The goal is to balance learning, responsibility and recreation.`;
    const message = document.getElementById("copyMessage");
    navigator.clipboard.writeText(agreement)
        .then(() => message.textContent = "Agreement copied successfully.")
        .catch(() => message.textContent = "Copy was unavailable. Please select and copy the agreement manually.");
}

// Scroll progress bar
addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    document.getElementById("scrollbar").style.width = (max > 0 ? scrollY / max * 100 : 0) + "%";
}, { passive: true });

// Fade cards in as they scroll into view, and count up the big numbers
function setupAnimations() {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
        const number = entry.target.querySelector("[data-count]");
        if (number) countUp(number);
    }), { threshold: 0.1 });

    document.querySelectorAll(".card, .section-heading").forEach((el, i) => {
        el.classList.add("reveal");
        el.style.transitionDelay = (i % 3) * 0.1 + "s";
        observer.observe(el);
    });
}

function countUp(el) {
    const target = Number(el.dataset.count);
    const unit = el.textContent.split(" ")[1];
    let start;
    requestAnimationFrame(function step(time) {
        start ??= time;
        const progress = Math.min((time - start) / 900, 1);
        el.textContent = Math.round(target * progress) + " " + unit;
        if (progress < 1) requestAnimationFrame(step);
    });
}

buildSchedule();
updateTracker();
setupAnimations();
