
<?php

// PERSONAL FINANCE DASHBOARD - AUTH API

// Mos i shfaq gabimet PHP si HTML në përgjigjen JSON.
ini_set("display_errors", "0");
ini_set("log_errors", "1");

header("Content-Type: application/json; charset=UTF-8");

// Konfigurimi i sesionit për localhost.
session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "httponly" => true,
    "samesite" => "Lax"
]);

session_start();

require_once __DIR__ . "/db.php";

// Funksioni për përgjigjet JSON.
function respond($status, $data) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

// Pranojmë vetëm POST.
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, [
        "success" => false,
        "error" => "Metoda nuk lejohet."
    ]);
}

// Leximi i të dhënave JSON.
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    respond(400, [
        "success" => false,
        "error" => "Të dhënat e dërguara nuk janë valide."
    ]);
}

$action = $data["action"] ?? "";

// REGJISTRIMI
if ($action === "register") {

    $username = trim($data["username"] ?? "");
    $email = trim($data["email"] ?? "");
    $password = $data["password"] ?? "";

    if (
        strlen($username) < 3 ||
        !filter_var($email, FILTER_VALIDATE_EMAIL) ||
        !is_string($password) ||
        strlen($password) < 8
    ) {
        respond(400, [
            "success" => false,
            "error" => "Kontrollo username, email dhe fjalëkalimin. Fjalëkalimi duhet të ketë së paku 8 karaktere."
        ]);
    }

    try {
        $hashedPassword = password_hash(
            $password,
            PASSWORD_DEFAULT
        );

        $stmt = $pdo->prepare(
            "INSERT INTO users (username, email, password)
             VALUES (:username, :email, :password)"
        );

        $stmt->execute([
            ":username" => $username,
            ":email" => $email,
            ":password" => $hashedPassword
        ]);

        respond(201, [
            "success" => true,
            "message" => "Llogaria u krijua me sukses."
        ]);

    } catch (PDOException $e) {

        if ($e->getCode() === "23000") {
            respond(409, [
                "success" => false,
                "error" => "Username ose emaili është përdorur."
            ]);
        }

        error_log($e->getMessage());

        respond(500, [
            "success" => false,
            "error" => "Gabim gjatë regjistrimit në databazë."
        ]);
    }
}

// KYÇJA
if ($action === "login") {

    $username = trim($data["username"] ?? "");
    $password = $data["password"] ?? "";

    if ($username === "" || !is_string($password) || $password === "") {
        respond(400, [
            "success" => false,
            "error" => "Plotëso username dhe fjalëkalimin."
        ]);
    }

    try {
        $stmt = $pdo->prepare(
            "SELECT id, username, password
             FROM users
             WHERE username = :username
             LIMIT 1"
        );

        $stmt->execute([
            ":username" => $username
        ]);

        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (
            !$user ||
            !password_verify($password, $user["password"])
        ) {
            respond(401, [
                "success" => false,
                "error" => "Username ose fjalëkalimi është gabim."
            ]);
        }

        session_regenerate_id(true);

        $_SESSION["user_id"] = (int) $user["id"];
        $_SESSION["username"] = $user["username"];

        respond(200, [
            "success" => true,
            "message" => "U kyçe me sukses.",
            "username" => $user["username"]
        ]);

    } catch (PDOException $e) {

        error_log($e->getMessage());

        respond(500, [
            "success" => false,
            "error" => "Gabim gjatë kyçjes."
        ]);
    }
}

// DALJA NGA LLOGARIA
if ($action === "logout") {

    $_SESSION = [];

    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();

        setcookie(session_name(), "", [
            "expires" => time() - 42000,
            "path" => $params["path"],
            "domain" => $params["domain"],
            "secure" => $params["secure"],
            "httponly" => $params["httponly"],
            "samesite" => "Lax"
        ]);
    }

    session_destroy();

    respond(200, [
        "success" => true,
        "message" => "Dole me sukses nga llogaria."
    ]);
}

// Veprim i panjohur.
respond(400, [
    "success" => false,
    "error" => "Veprimi nuk është valid."
]);
