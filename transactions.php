
<?php
session_start();
require_once "db.php";

header("Content-Type: application/json; charset=UTF-8");

// Kontrollo nëse përdoruesi është kyçur
if (!isset($_SESSION["user_id"])) {
    http_response_code(401);
    echo json_encode([
        "error" => "Duhet të kyçesh për të vazhduar."
    ]);
    exit;
}

$userId = (int) $_SESSION["user_id"];
$method = $_SERVER["REQUEST_METHOD"];

// MARRJA E TRANSAKSIONEVE
if ($method === "GET") {
    $stmt = $pdo->prepare(
        "SELECT id, type, title AS description,
                amount, transaction_date AS date
         FROM transactions
         WHERE user_id = ?
         ORDER BY transaction_date DESC, id DESC"
    );

    $stmt->execute([$userId]);

    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    exit;
}

// SHTIMI I TRANSAKSIONIT
if ($method === "POST") {
    $data = json_decode(file_get_contents("php://input"), true);

    $type = $data["type"] ?? "";
    $description = trim($data["description"] ?? "");
    $amount = $data["amount"] ?? 0;
    $date = $data["date"] ?? "";

    if (
        !in_array($type, ["income", "expense"], true) ||
        $description === "" ||
        !is_numeric($amount) ||
        !is_finite((float)$amount) ||
        (float)$amount <= 0 ||
        !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)
    ) {
        http_response_code(400);
        echo json_encode(["error" => "Të dhënat nuk janë valide."]);
        exit;
    }

    try {
        $stmt = $pdo->prepare(
            "INSERT INTO transactions
             (user_id, type, title, amount, transaction_date)
             VALUES (?, ?, ?, ?, ?)"
        );

        $stmt->execute([
            $userId,
            $type,
            $description,
            $amount,
            $date
        ]);

        echo json_encode([
            "success" => true,
            "id" => $pdo->lastInsertId()
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Gabim gjatë ruajtjes."]);
    }

    exit;
}

// FSHIRJA E TRANSAKSIONIT
if ($method === "DELETE") {
    $id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

    if (!$id || $id <= 0) {
        http_response_code(400);
        echo json_encode(["error" => "ID nuk është valide."]);
        exit;
    }

    $stmt = $pdo->prepare(
        "DELETE FROM transactions
         WHERE id = ? AND user_id = ?"
    );

    $stmt->execute([$id, $userId]);

    echo json_encode([
        "success" => true,
        "deleted" => $stmt->rowCount()
    ]);
    exit;
}

http_response_code(405);
echo json_encode(["error" => "Metoda nuk lejohet."]);
