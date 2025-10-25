// --- Імпорт необхідних модулів ---
const fs = require("fs").promises;
const http = require("http");
const { Command } = require("commander");
const { XMLBuilder } = require("fast-xml-parser");

// --- Налаштування параметрів ---
const program = new Command();
program
  .requiredOption("-i, --input <path>", "шлях до JSON файлу")
  .requiredOption("-h, --host <host>", "адреса сервера")
  .requiredOption("-p, --port <port>", "порт сервера");

program.parse(process.argv);
const options = program.opts();

// --- Створення сервера ---
const server = http.createServer(async (req, res) => {
  try {
    // Зчитуємо файл
    const text = await fs.readFile(options.input, "utf-8");

    // Якщо JSON неправильного формату (по рядках) — перетворюємо його
    let data;
    try {
      data = JSON.parse(text); // пробуємо як звичайний JSON
    } catch {
      // Якщо не виходить — сприймаємо файл як набір JSON-рядків
      const lines = text.trim().split("\n");
      data = lines.map(line => JSON.parse(line));
    }

    // --- Обробка параметрів запиту ---
    const url = new URL(req.url, `http://${options.host}:${options.port}`);
    const query = url.searchParams;
    const showVariety = query.get("variety") === "true";
    const minLength = parseFloat(query.get("min_petal_length"));

    // --- Фільтрація ---
    let filtered = data;
    if (!isNaN(minLength)) {
      filtered = data.filter(flower => flower["petal.length"] > minLength);
    }

    // --- Формування потрібних полів ---
    const result = filtered.map(flower => {
      const item = {
        petal_length: flower["petal.length"],
        petal_width: flower["petal.width"],
      };
      if (showVariety) item.variety = flower.variety;
      return item;
    });

    // --- Формування XML ---
    const builder = new XMLBuilder({ format: true });
    const xml = builder.build({ irises: { flower: result } });

    // --- Відповідь серверу ---
    res.writeHead(200, { "Content-Type": "application/xml" });
    res.end(xml);

  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Помилка: " + err.message);
  }
});

// --- Запуск сервера ---
server.listen(options.port, options.host, () => {
  console.log(`Сервер працює на http://${options.host}:${options.port}`);
});
