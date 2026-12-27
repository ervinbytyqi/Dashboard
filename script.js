
/* ==========================================
   PERSONAL FINANCE DASHBOARD - MYSQL API
========================================== */

const API_URL = "api/transactions.php";

/* ELEMENTET HTML */

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const overlay = document.getElementById("sidebarOverlay");

const transactionForm = document.getElementById("transactionForm");
const transactionList = document.getElementById("transactionList");
const chartRange = document.getElementById("chartRange");
const financialChart = document.getElementById("financialChart");

let transactions = [];


/* ==========================================
   COMMUNICATION WITH PHP / MYSQL
========================================== */

async function loadTransactions() {
    try {
        const response = await fetch(API_URL, {
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.replace("login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Nuk u morën transaksionet.");
        }

        const data = await response.json();

        // Sigurohemi që shumat të jenë numra
        transactions = data.map(t => ({
            ...t,
            amount: Number(t.amount)
        }));

        updateDashboard();

    } catch (error) {
        console.error("Gabim gjatë ngarkimit:", error);
        alert("Gabim gjatë marrjes së transaksioneve nga databaza.");
    }
}


async function addTransaction(transaction) {
    const response = await fetch(API_URL, {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(transaction)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Gabim gjatë regjistrimit.");
    }

    await loadTransactions();
}


async function removeTransaction(id) {
    const response = await fetch(
        `${API_URL}?id=${encodeURIComponent(id)}`,
        {
            method: "DELETE",
            credentials: "same-origin"
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Gabim gjatë fshirjes.");
    }

    await loadTransactions();
}


/* ==========================================
   DATE AND MONEY
========================================== */

function localDateString(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
}


function formatMoney(amount) {
    return new Intl.NumberFormat("de-DE", {
        style: "currency",
        currency: "EUR"
    }).format(Number(amount) || 0);
}


function formatDate(date) {
    const [y, m, d] = date.split("-");
    return `${d}.${m}.${y}`;
}


/* ==========================================
   SIDEBAR
========================================== */

function closeMenu() {
    if (sidebar) sidebar.classList.remove("open");
    if (overlay) overlay.classList.remove("show");

    if (menuToggle) {
        menuToggle.setAttribute("aria-expanded", "false");
    }
}


if (menuToggle) {
    menuToggle.addEventListener("click", () => {
        const opened = sidebar.classList.toggle("open");

        if (overlay) {
            overlay.classList.toggle("show", opened);
        }

        menuToggle.setAttribute("aria-expanded", String(opened));
    });
}


if (overlay) {
    overlay.addEventListener("click", closeMenu);
}


document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeMenu();
    }
});


document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
        closeMenu();
    });
});


/* ==========================================
   ADD TRANSACTION
========================================== */

if (transactionForm) {
    transactionForm.addEventListener("submit", async event => {
        event.preventDefault();

        const type = document.getElementById("transactionType").value;

        const description = document
            .getElementById("transactionDescription")
            .value.trim();

        const amount = Number(
            document.getElementById("transactionAmount").value
        );

        const date = document.getElementById("transactionDate").value;

        if (
            !description ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !date
        ) {
            alert("Plotëso të gjitha fushat saktë.");
            return;
        }

        if (!["income", "expense"].includes(type)) {
            alert("Lloji i transaksionit nuk është i vlefshëm.");
            return;
        }

        try {
            await addTransaction({
                type,
                description,
                amount,
                date
            });

            transactionForm.reset();

            document.getElementById("transactionDate").value =
                localDateString();

            alert("Transaksioni u ruajt në MySQL!");

        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    });
}


/* ==========================================
   DELETE TRANSACTION
========================================== */

async function deleteTransaction(id) {
    if (!confirm("A dëshiron ta fshish këtë transaksion?")) {
        return;
    }

    try {
        await removeTransaction(id);

        alert("Transaksioni u fshi me sukses!");

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


/* ==========================================
   FINANCIAL CALCULATIONS
========================================== */

function calculateFinances() {
    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
        const amount = Number(t.amount) || 0;

        if (t.type === "income") {
            income += amount;
        } else if (t.type === "expense") {
            expense += amount;
        }
    });

    return {
        income,
        expense,
        balance: income - expense
    };
}


/* ==========================================
   SUMMARY
========================================== */

function updateSummary() {
    const data = calculateFinances();

    document.getElementById("totalIncome").textContent =
        formatMoney(data.income);

    document.getElementById("totalExpense").textContent =
        formatMoney(data.expense);

    const balanceElement = document.getElementById("totalBalance");

    balanceElement.textContent = formatMoney(data.balance);

    balanceElement.style.color =
        data.balance < 0 ? "#F06464" : "#20C879";
}


/* ==========================================
   CIRCULAR PROGRESS
========================================== */

function updateCircle(id, textId, percentage, color) {
    const circle = document.getElementById(id);
    const text = document.getElementById(textId);

    if (!circle || !text) return;

    const visible = Math.max(0, Math.min(100, percentage));

    circle.style.background = `
        conic-gradient(
            ${color} ${visible * 3.6}deg,
            #33443A ${visible * 3.6}deg
        )
    `;

    text.textContent = `${Math.round(percentage)}%`;
    text.style.color = color;
}


function updateCircles() {
    const data = calculateFinances();

    const total = data.income + data.expense;

    const incomePercent = total
        ? data.income / total * 100
        : 0;

    const expensePercent = total
        ? data.expense / total * 100
        : 0;

    const profitPercent = data.income
        ? data.balance / data.income * 100
        : 0;

    updateCircle(
        "incomeCircle",
        "incomePercent",
        incomePercent,
        "#20C879"
    );

    updateCircle(
        "expenseCircle",
        "expensePercent",
        expensePercent,
        "#E5A343"
    );

    updateCircle(
        "profitCircle",
        "profitPercent",
        profitPercent,
        data.balance < 0 ? "#F06464" : "#20C879"
    );

    document.getElementById("incomeCircleValue").textContent =
        formatMoney(data.income);

    document.getElementById("expenseCircleValue").textContent =
        formatMoney(data.expense);

    document.getElementById("profitCircleValue").textContent =
        formatMoney(data.balance);
}


/* ==========================================
   TRANSACTION HISTORY
========================================== */

function renderTransactions() {
    transactionList.replaceChildren();

    if (transactions.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.className = "empty-message";
        cell.textContent = "Nuk ka ende transaksione.";

        row.appendChild(cell);
        transactionList.appendChild(row);

        return;
    }

    const sorted = [...transactions].sort((a, b) =>
        b.date.localeCompare(a.date) ||
        Number(b.id) - Number(a.id)
    );

    sorted.forEach(t => {
        const row = document.createElement("tr");

        const description = document.createElement("td");
        description.textContent = t.description;

        const type = document.createElement("td");

        type.textContent =
            t.type === "income" ? "E hyrë" : "Shpenzim";

        type.className =
            t.type === "income" ? "type-income" : "type-expense";

        const date = document.createElement("td");
        date.textContent = formatDate(t.date);

        const amount = document.createElement("td");

        amount.textContent =
            (t.type === "income" ? "+" : "-") +
            formatMoney(t.amount);

        amount.className = type.className;

        const action = document.createElement("td");
        const button = document.createElement("button");

        button.textContent = "Fshij";
        button.className = "delete-btn";

        button.addEventListener("click", () => {
            deleteTransaction(t.id);
        });

        action.appendChild(button);

        row.append(
            description,
            type,
            date,
            amount,
            action
        );

        transactionList.appendChild(row);
    });
}


/* ==========================================
   FINANCIAL CHART
========================================== */

function updateChart() {
    const days = Number(chartRange.value);

    const today = new Date();
    const dailyData = [];

    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate() - i
        );

        const key = localDateString(date);

        let income = 0;
        let expense = 0;

        transactions.forEach(t => {
            if (t.date === key) {
                const amount = Number(t.amount) || 0;

                if (t.type === "income") {
                    income += amount;
                } else if (t.type === "expense") {
                    expense += amount;
                }
            }
        });

        dailyData.push({
            date,
            income,
            expense
        });
    }

    const max = Math.max(
        1,
        ...dailyData.flatMap(d => [
            d.income,
            d.expense
        ])
    );

    financialChart.replaceChildren();

    dailyData.forEach(d => {
        const column = document.createElement("div");
        column.className = "chart-column";

        const group = document.createElement("div");
        group.className = "bar-group";

        const income = document.createElement("div");
        income.className = "bar income-bar";

        income.style.height = `${d.income / max * 100}%`;

        income.title =
            `Të hyrat: ${formatMoney(d.income)}`;

        const expense = document.createElement("div");
        expense.className = "bar expense-bar";

        expense.style.height = `${d.expense / max * 100}%`;

        expense.title =
            `Shpenzimet: ${formatMoney(d.expense)}`;

        group.append(income, expense);

        const label = document.createElement("small");

        label.textContent =
            `${d.date.getDate()}.${d.date.getMonth() + 1}`;

        column.append(group, label);

        financialChart.appendChild(column);
    });
}


if (chartRange) {
    chartRange.addEventListener("change", updateChart);
}


/* ==========================================
   UPDATE DASHBOARD
========================================== */

function updateDashboard() {
    updateSummary();
    updateCircles();
    renderTransactions();
    updateChart();
}


/* ==========================================
   USER SESSION
========================================== */

async function verifySession() {
    try {
        const response = await fetch("api/check_session.php", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            window.location.replace("login.html");
            return;
        }

        const user = await response.json();

        console.log("Përdoruesi i kyçur:", user.username);

        // Shfaq emrin e përdoruesit
        const usernameElement =
            document.getElementById("loggedUsername");

        const avatarElement =
            document.getElementById("userAvatar");

        if (usernameElement) {
            usernameElement.textContent = user.username;
        }

        if (avatarElement) {
            avatarElement.textContent =
                user.username.charAt(0).toUpperCase();
        }

        // Ngarko transaksionet vetëm një herë
        await loadTransactions();

    } catch (error) {
        console.error(
            "Gabim gjatë kontrollimit të sesionit:",
            error
        );

        window.location.replace("login.html");
    }
}


/* ==========================================
   LOGOUT
========================================== */

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        if (!confirm("A dëshiron të dalësh nga llogaria?")) {
            return;
        }

        try {
            const response = await fetch("api/auth.php", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    action: "logout"
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Gabim gjatë daljes."
                );
            }

            window.location.replace("login.html");

        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    });
}


/* ==========================================
   INITIALIZATION
========================================== */

// Data aktuale
const currentDateElement =
    document.getElementById("currentDate");

if (currentDateElement) {
    currentDateElement.textContent =
        new Intl.DateTimeFormat("sq-AL", {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(new Date());
}

// Data automatike në formular
const transactionDateInput =
    document.getElementById("transactionDate");

if (transactionDateInput) {
    transactionDateInput.value = localDateString();
}

// Kontrollo sesionin dhe pastaj ngarko Dashboard-in
verifySession();

console.log("FinancePro është gati!");
