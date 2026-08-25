const express = require("express");
const { initializeDatabase, getPool } = require("./db");

const app = express();

app.use(express.json());

function asyncHandler(fn) {
  return (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
}

function validateId(id) {
  return Number.isInteger(Number(id)) && Number(id) > 0;
}

// Home
app.get("/", (req, res) => {
  res.json({
    message: "Assignment 4 Store REST API is running",
    baseUrl: "/api"
  });
});

// ================= PRODUCTS =================

// Create Product
app.post("/api/products", asyncHandler(async (req, res) => {
  const {
    ProductName,
    Price,
    StockQuantity,
    SupplierID
  } = req.body;

  if (
    !ProductName ||
    Price === undefined ||
    StockQuantity === undefined ||
    !SupplierID
  ) {
    return res.status(400).json({
      error: "ProductName, Price, StockQuantity and SupplierID are required."
    });
  }

  const db = getPool();

  const [supplier] = await db.execute(
    "SELECT SupplierID FROM Suppliers WHERE SupplierID = ?",
    [SupplierID]
  );

  if (!supplier.length) {
    return res.status(400).json({
      error: "Supplier does not exist."
    });
  }

  const [result] = await db.execute(
    `INSERT INTO Products
    (ProductName, Price, StockQuantity, SupplierID)
    VALUES (?, ?, ?, ?)`,
    [ProductName, Price, StockQuantity, SupplierID]
  );

  const [rows] = await db.execute(
    `SELECT p.*, s.SupplierName
    FROM Products p
    JOIN Suppliers s ON p.SupplierID = s.SupplierID
    WHERE p.ProductID = ?`,
    [result.insertId]
  );

  res.status(201).json(rows[0]);
}));

// Get All Products
app.get("/api/products", asyncHandler(async (req, res) => {
  const db = getPool();

  const [rows] = await db.execute(`
    SELECT p.*, s.SupplierName
    FROM Products p
    JOIN Suppliers s ON p.SupplierID = s.SupplierID
    ORDER BY p.ProductID
  `);

  res.json(rows);
}));

// Get Product By ID
app.get("/api/products/:id", asyncHandler(async (req, res) => {
  if (!validateId(req.params.id)) {
    return res.status(400).json({
      error: "Invalid product ID."
    });
  }

  const db = getPool();

  const [rows] = await db.execute(
    `SELECT p.*, s.SupplierName
    FROM Products p
    JOIN Suppliers s ON p.SupplierID = s.SupplierID
    WHERE p.ProductID = ?`,
    [req.params.id]
  );

  if (!rows.length) {
    return res.status(404).json({
      error: "Product not found."
    });
  }

  res.json(rows[0]);
}));

// Update Product
app.put("/api/products/:id", asyncHandler(async (req, res) => {
  if (!validateId(req.params.id)) {
    return res.status(400).json({
      error: "Invalid product ID."
    });
  }

  const {
    ProductName,
    Price,
    StockQuantity,
    SupplierID
  } = req.body;

  if (
    !ProductName ||
    Price === undefined ||
    StockQuantity === undefined ||
    !SupplierID
  ) {
    return res.status(400).json({
      error: "ProductName, Price, StockQuantity and SupplierID are required."
    });
  }

  const db = getPool();

  const [supplier] = await db.execute(
    "SELECT SupplierID FROM Suppliers WHERE SupplierID = ?",
    [SupplierID]
  );

  if (!supplier.length) {
    return res.status(400).json({
      error: "Supplier does not exist."
    });
  }

  const [result] = await db.execute(
    `UPDATE Products
    SET ProductName = ?,
        Price = ?,
        StockQuantity = ?,
        SupplierID = ?
    WHERE ProductID = ?`,
    [
      ProductName,
      Price,
      StockQuantity,
      SupplierID,
      req.params.id
    ]
  );

  if (!result.affectedRows) {
    return res.status(404).json({
      error: "Product not found."
    });
  }

  const [rows] = await db.execute(
    "SELECT * FROM Products WHERE ProductID = ?",
    [req.params.id]
  );

  res.json(rows[0]);
}));

// Delete Product
app.delete("/api/products/:id", asyncHandler(async (req, res) => {
  if (!validateId(req.params.id)) {
    return res.status(400).json({
      error: "Invalid product ID."
    });
  }

  const db = getPool();

  try {
    const [result] = await db.execute(
      "DELETE FROM Products WHERE ProductID = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        error: "Product not found."
      });
    }

    res.json({
      message: "Product deleted successfully."
    });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        error: "Cannot delete this product because it has sales records."
      });
    }

    throw error;
  }
}));

// ================= SUPPLIERS =================

// Create Supplier
app.post("/api/suppliers", asyncHandler(async (req, res) => {
  const {
    SupplierName,
    ContactNumber
  } = req.body;

  if (!SupplierName) {
    return res.status(400).json({
      error: "SupplierName is required."
    });
  }

  const db = getPool();

  const [result] = await db.execute(
    `INSERT INTO Suppliers
    (SupplierName, ContactNumber)
    VALUES (?, ?)`,
    [SupplierName, ContactNumber || null]
  );

  const [rows] = await db.execute(
    "SELECT * FROM Suppliers WHERE SupplierID = ?",
    [result.insertId]
  );

  res.status(201).json(rows[0]);
}));

// Get All Suppliers
app.get("/api/suppliers", asyncHandler(async (req, res) => {
  const db = getPool();

  const [rows] = await db.execute(
    "SELECT * FROM Suppliers ORDER BY SupplierID"
  );

  res.json(rows);
}));

// Get Supplier By ID
app.get("/api/suppliers/:id", asyncHandler(async (req, res) => {
  if (!validateId(req.params.id)) {
    return res.status(400).json({
      error: "Invalid supplier ID."
    });
  }

  const db = getPool();

  const [rows] = await db.execute(
    "SELECT * FROM Suppliers WHERE SupplierID = ?",
    [req.params.id]
  );

  if (!rows.length) {
    return res.status(404).json({
      error: "Supplier not found."
    });
  }

  res.json(rows[0]);
}));

// Update Supplier
app.put("/api/suppliers/:id", asyncHandler(async (req, res) => {
  if (!validateId(req.params.id)) {
    return res.status(400).json({
      error: "Invalid supplier ID."
    });
  }

  const {
    SupplierName,
    ContactNumber
  } = req.body;

  if (!SupplierName) {
    return res.status(400).json({
      error: "SupplierName is required."
    });
  }

  const db = getPool();

  const [result] = await db.execute(
    `UPDATE Suppliers
    SET SupplierName = ?,
        ContactNumber = ?
    WHERE SupplierID = ?`,
    [
      SupplierName,
      ContactNumber || null,
      req.params.id
    ]
  );

  if (!result.affectedRows) {
    return res.status(404).json({
      error: "Supplier not found."
    });
  }

  const [rows] = await db.execute(
    "SELECT * FROM Suppliers WHERE SupplierID = ?",
    [req.params.id]
  );

  res.json(rows[0]);
}));

// Delete Supplier
app.delete("/api/suppliers/:id", asyncHandler(async (req, res) => {
  if (!validateId(req.params.id)) {
    return res.status(400).json({
      error: "Invalid supplier ID."
    });
  }

  const db = getPool();

  try {
    const [result] = await db.execute(
      "DELETE FROM Suppliers WHERE SupplierID = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        error: "Supplier not found."
      });
    }

    res.json({
      message: "Supplier deleted successfully."
    });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        error: "Cannot delete this supplier because products reference it."
      });
    }

    throw error;
  }
}));

// ================= SALES =================

// Create Sale
app.post("/api/sales", asyncHandler(async (req, res) => {
  const {
    ProductID,
    QuantitySold,
    SaleDate
  } = req.body;

  if (!ProductID || !QuantitySold || !SaleDate) {
    return res.status(400).json({
      error: "ProductID, QuantitySold and SaleDate are required."
    });
  }

  if (Number(QuantitySold) <= 0) {
    return res.status(400).json({
      error: "QuantitySold must be greater than zero."
    });
  }

  const db = getPool();
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [products] = await connection.execute(
      `SELECT ProductID, StockQuantity
      FROM Products
      WHERE ProductID = ?
      FOR UPDATE`,
      [ProductID]
    );

    if (!products.length) {
      await connection.rollback();

      return res.status(404).json({
        error: "Product not found."
      });
    }

    if (products[0].StockQuantity < Number(QuantitySold)) {
      await connection.rollback();

      return res.status(400).json({
        error: "Not enough stock."
      });
    }

    const [result] = await connection.execute(
      `INSERT INTO Sales
      (ProductID, QuantitySold, SaleDate)
      VALUES (?, ?, ?)`,
      [
        ProductID,
        QuantitySold,
        SaleDate
      ]
    );

    await connection.execute(
      `UPDATE Products
      SET StockQuantity = StockQuantity - ?
      WHERE ProductID = ?`,
      [
        QuantitySold,
        ProductID
      ]
    );

    await connection.commit();

    const [rows] = await db.execute(
      `SELECT
        s.SaleID,
        p.ProductName,
        s.QuantitySold,
        s.SaleDate
      FROM Sales s
      JOIN Products p
        ON s.ProductID = p.ProductID
      WHERE s.SaleID = ?`,
      [result.insertId]
    );

    res.status(201).json(rows[0]);

  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

// Get All Sales
app.get("/api/sales", asyncHandler(async (req, res) => {
  const db = getPool();

  const [rows] = await db.execute(`
    SELECT
      s.SaleID,
      s.ProductID,
      p.ProductName,
      s.QuantitySold,
      s.SaleDate
    FROM Sales s
    JOIN Products p
      ON s.ProductID = p.ProductID
    ORDER BY s.SaleDate, s.SaleID
  `);

  res.json(rows);
}));

// Get Sales By Product
app.get(
  "/api/sales/product/:productId",
  asyncHandler(async (req, res) => {

    if (!validateId(req.params.productId)) {
      return res.status(400).json({
        error: "Invalid product ID."
      });
    }

    const db = getPool();

    const [rows] = await db.execute(
      `SELECT
        s.SaleID,
        s.ProductID,
        p.ProductName,
        s.QuantitySold,
        s.SaleDate
      FROM Sales s
      JOIN Products p
        ON s.ProductID = p.ProductID
      WHERE s.ProductID = ?
      ORDER BY s.SaleDate, s.SaleID`,
      [req.params.productId]
    );

    res.json(rows);
  })
);

// ================= DATABASE MODIFICATIONS =================

// Add Category
app.post(
  "/api/admin/add-category",
  asyncHandler(async (req, res) => {

    const db = getPool();

    try {
      await db.query(
        "ALTER TABLE Products ADD COLUMN Category VARCHAR(100)"
      );

      res.json({
        message: "Category column added successfully."
      });

    } catch (error) {

      if (error.code === "ER_DUP_FIELDNAME") {
        return res.status(409).json({
          error: "Category column already exists."
        });
      }

      throw error;
    }
  })
);

// Remove Category
app.post(
  "/api/admin/remove-category",
  asyncHandler(async (req, res) => {

    const db = getPool();

    try {
      await db.query(
        "ALTER TABLE Products DROP COLUMN Category"
      );

      res.json({
        message: "Category column removed successfully."
      });

    } catch (error) {

      if (error.code === "ER_CANT_DROP_FIELD_OR_KEY") {
        return res.status(404).json({
          error: "Category column does not exist."
        });
      }

      throw error;
    }
  })
);

// Change Contact Number
app.post(
  "/api/admin/change-contact-number",
  asyncHandler(async (req, res) => {

    const db = getPool();

    await db.query(
      "ALTER TABLE Suppliers MODIFY COLUMN ContactNumber VARCHAR(15)"
    );

    res.json({
      message: "ContactNumber changed to VARCHAR(15)."
    });
  })
);

// Product Name NOT NULL
app.post(
  "/api/admin/product-name-not-null",
  asyncHandler(async (req, res) => {

    const db = getPool();

    await db.query(
      "ALTER TABLE Products MODIFY COLUMN ProductName VARCHAR(255) NOT NULL"
    );

    res.json({
      message: "ProductName is now NOT NULL."
    });
  })
);

// ================= ASSIGNMENT DATA =================

// Seed Required Assignment Data
app.post(
  "/api/assignment/seed",
  asyncHandler(async (req, res) => {

    const db = getPool();
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const [supplierRows] = await connection.execute(
        "SELECT SupplierID FROM Suppliers WHERE SupplierName = ? LIMIT 1",
        ["FreshFoods"]
      );

      let supplierId;

      if (supplierRows.length) {
        supplierId = supplierRows[0].SupplierID;
      } else {

        const [result] = await connection.execute(
          `INSERT INTO Suppliers
          (SupplierName, ContactNumber)
          VALUES (?, ?)`,
          [
            "FreshFoods",
            "01001234567"
          ]
        );

        supplierId = result.insertId;
      }

      const products = [
        ["Milk", 15.00, 50],
        ["Bread", 10.00, 30],
        ["Eggs", 20.00, 40]
      ];

      const productIds = {};

      for (const [name, price, stock] of products) {

        const [rows] = await connection.execute(
          "SELECT ProductID FROM Products WHERE ProductName = ? LIMIT 1",
          [name]
        );

        if (rows.length) {
          productIds[name] = rows[0].ProductID;
        } else {

          const [result] = await connection.execute(
            `INSERT INTO Products
            (ProductName, Price, StockQuantity, SupplierID)
            VALUES (?, ?, ?, ?)`,
            [
              name,
              price,
              stock,
              supplierId
            ]
          );

          productIds[name] = result.insertId;
        }
      }

      const [saleRows] = await connection.execute(
        `SELECT SaleID
        FROM Sales
        WHERE ProductID = ?
        AND QuantitySold = 2
        AND SaleDate = '2025-05-20'
        LIMIT 1`,
        [productIds.Milk]
      );

      if (!saleRows.length) {

        await connection.execute(
          `INSERT INTO Sales
          (ProductID, QuantitySold, SaleDate)
          VALUES (?, 2, '2025-05-20')`,
          [productIds.Milk]
        );

        await connection.execute(
          `UPDATE Products
          SET StockQuantity = StockQuantity - 2
          WHERE ProductID = ?`,
          [productIds.Milk]
        );
      }

      await connection.commit();

      res.json({
        message: "Required assignment data inserted successfully."
      });

    } catch (error) {

      await connection.rollback();
      throw error;

    } finally {
      connection.release();
    }
  })
);

// Change Bread Price
app.patch(
  "/api/assignment/bread-price",
  asyncHandler(async (req, res) => {

    const db = getPool();

    const [result] = await db.execute(
      "UPDATE Products SET Price = 25.00 WHERE ProductName = 'Bread'"
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        error: "Bread was not found."
      });
    }

    res.json({
      message: "Bread price updated to 25.00."
    });
  })
);

// Delete Eggs
app.delete(
  "/api/assignment/eggs",
  asyncHandler(async (req, res) => {

    const db = getPool();

    try {

      const [result] = await db.execute(
        "DELETE FROM Products WHERE ProductName = 'Eggs'"
      );

      if (!result.affectedRows) {
        return res.status(404).json({
          error: "Eggs was not found."
        });
      }

      res.json({
        message: "Eggs deleted successfully."
      });

    } catch (error) {

      if (error.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
          error: "Cannot delete Eggs because it has sales records."
        });
      }

      throw error;
    }
  })
);

// ================= REPORTS =================

// Total Sold
app.get(
  "/api/reports/total-sold",
  asyncHandler(async (req, res) => {

    const db = getPool();

    const [rows] = await db.execute(`
      SELECT
        p.ProductID,
        p.ProductName,
        COALESCE(SUM(s.QuantitySold), 0) AS TotalQuantitySold
      FROM Products p
      LEFT JOIN Sales s
        ON p.ProductID = s.ProductID
      GROUP BY p.ProductID, p.ProductName
      ORDER BY TotalQuantitySold DESC
    `);

    res.json(rows);
  })
);

// Highest Stock
app.get(
  "/api/reports/highest-stock",
  asyncHandler(async (req, res) => {

    const db = getPool();

    const [rows] = await db.execute(`
      SELECT
        ProductID,
        ProductName,
        StockQuantity
      FROM Products
      WHERE StockQuantity = (
        SELECT MAX(StockQuantity)
        FROM Products
      )
    `);

    res.json(rows);
  })
);

// Suppliers Starting With F
app.get(
  "/api/reports/suppliers-starting-f",
  asyncHandler(async (req, res) => {

    const db = getPool();

    const [rows] = await db.execute(`
      SELECT
        SupplierID,
        SupplierName,
        ContactNumber
      FROM Suppliers
      WHERE SupplierName LIKE 'F%'
      ORDER BY SupplierName
    `);

    res.json(rows);
  })
);

// Products Never Sold
app.get(
  "/api/reports/never-sold",
  asyncHandler(async (req, res) => {

    const db = getPool();

    const [rows] = await db.execute(`
      SELECT
        p.ProductID,
        p.ProductName,
        p.Price,
        p.StockQuantity
      FROM Products p
      LEFT JOIN Sales s
        ON p.ProductID = s.ProductID
      WHERE s.SaleID IS NULL
      ORDER BY p.ProductID
    `);

    res.json(rows);
  })
);

// Sales Details
app.get(
  "/api/reports/sales-details",
  asyncHandler(async (req, res) => {

    const db = getPool();

    const [rows] = await db.execute(`
      SELECT
        p.ProductName,
        s.QuantitySold,
        s.SaleDate
      FROM Sales s
      JOIN Products p
        ON s.ProductID = p.ProductID
      ORDER BY s.SaleDate, s.SaleID
    `);

    res.json(rows);
  })
);

// ================= ERROR HANDLING =================

app.use((err, req, res, next) => {

  console.error(err);

  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({
      error: "Referenced record does not exist."
    });
  }

  if (err.code === "ER_DATA_TOO_LONG") {
    return res.status(400).json({
      error: "One of the supplied values is too long."
    });
  }

  res.status(500).json({
    error: "Internal server error.",
    message: err.message
  });
});

// ================= START SERVER =================

const PORT = Number(process.env.PORT || 3000);

initializeDatabase()
  .then(() => {

    app.listen(PORT, () => {
      console.log(
        `Server running on http://localhost:${PORT}`
      );
    });

  })
  .catch((error) => {

    console.error("Startup failed:", error);
    process.exit(1);

  });