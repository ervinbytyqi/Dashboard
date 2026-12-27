
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authMessage = document.getElementById("authMessage");

function showForm(type) {
    loginForm.classList.toggle("active", type === "login");
    registerForm.classList.toggle("active", type === "register");

    loginTab.classList.toggle("active", type === "login");
    registerTab.classList.toggle("active", type === "register");

    authMessage.textContent = "";
}

loginTab.addEventListener("click", () => showForm("login"));
registerTab.addEventListener("click", () => showForm("register"));

async function sendAuth(data) {
    const response = await fetch("api/auth.php", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Ndodhi një gabim.");
    }

    return result;
}

registerForm.addEventListener("submit", async event => {
    event.preventDefault();

    const username = document.getElementById("registerUsername").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {
        const result = await sendAuth({
            action: "register",
            username,
            email,
            password
        });

        authMessage.textContent = result.message;
        registerForm.reset();
        showForm("login");
        authMessage.textContent = "Llogaria u krijua! Tani mund të kyçesh.";
    } catch (error) {
        authMessage.textContent = error.message;
    }
});

loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        await sendAuth({
            action: "login",
            username,
            password
        });

        window.location.href = "index.html";
    } catch (error) {
        authMessage.textContent = error.message;
    }
});
