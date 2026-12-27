
<?php

require_once "db.php";

$username = "demo";
$email = "demo@example.com";
$password = password_hash("FinanceDemo2026!", PASSWORD_DEFAULT);

$stmt = $conn->prepare(
    "SELECT id FROM users WHERE username = ?"
);
$stmt->execute([$username]);

$user = $stmt->fetch();

if (!$user) {
    $stmt = $conn->prepare(
        "INSERT INTO users (username, email, password)
         VALUES (?, ?, ?)"
    );

    $stmt->execute([$username, $email, $password]);

    echo "Perdoruesi testues u krijua!";
} else {
    echo "Perdoruesi testues ekziston!";
}
