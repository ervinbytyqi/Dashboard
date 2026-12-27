
<?php

$host = "127.0.0.1";
$port = 3306;
$dbname = "finance_dashboard";
$username = "root";

// Vendose këtu password-in aktual të MySQL.
// Mos e publiko ose dërgo në chat.
$password = "Bytyqi678.";

try {

    $pdo = new PDO(
        "mysql:host=$host;port=$port;dbname=$dbname;charset=utf8mb4",
        $username,
        $password
    );

    $pdo->setAttribute(
        PDO::ATTR_ERRMODE,
        PDO::ERRMODE_EXCEPTION
    );

    $pdo->setAttribute(
        PDO::ATTR_DEFAULT_FETCH_MODE,
        PDO::FETCH_ASSOC
    );

} catch (PDOException $e) {

    error_log("MySQL connection error: " . $e->getMessage());

    http_response_code(500);

    header("Content-Type: application/json; charset=UTF-8");

    echo json_encode([
        "success" => false,
        "error" => "Nuk mund të lidhemi me databazën."
    ]);

    exit;
}
