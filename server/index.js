const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "secretkey123";

app.use(cors());
app.use(express.json());

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/phone_shop";

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB error:", err.message));

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    oldPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      default: null,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      default: "",
      trim: true,
    },
    items: [
      {
        productId: {
          type: String,
          required: true,
        },
        name: {
          type: String,
          required: true,
          trim: true,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        subtotal: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      default: "pending",
      enum: ["pending", "confirmed", "shipping", "completed", "cancelled"],
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
const Product = mongoose.model("Product", productSchema);
const Order = mongoose.model("Order", orderSchema);

app.get("/", (req, res) => {
  res.send("API running...");
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy",
    mongodbState: mongoose.connection.readyState,
  });
});

app.post("/register", async (req, res) => {
  try {
    const { fullName, email, password, phone } = req.body;

    if (!fullName || !email || !password || !phone) {
      return res.status(400).json({
        message: "Vui lòng nhập đầy đủ thông tin",
      });
    }

    const existingUser = await User.findOne({ email: email.trim() });
    if (existingUser) {
      return res.status(400).json({
        message: "Email đã tồn tại",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      fullName,
      email: email.trim(),
      password: hashedPassword,
      phone,
    });

    await newUser.save();

    res.status(201).json({
      message: "Đăng ký thành công",
    });
  } catch (error) {
    console.log("Register error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Vui lòng nhập email và mật khẩu",
      });
    }

    const user = await User.findOne({ email: email.trim() });
    if (!user) {
      return res.status(400).json({
        message: "Email không tồn tại",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Sai mật khẩu",
      });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Đăng nhập thành công",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.log("Login error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.get("/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    console.log("Get products error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.post("/products", async (req, res) => {
  try {
    const { name, price, oldPrice, brand, image, description } = req.body;

    if (!name || !price || !brand || !image) {
      return res.status(400).json({
        message: "Thiếu thông tin sản phẩm",
      });
    }

    const newProduct = new Product({
      name,
      price: Number(price),
      oldPrice: Number(oldPrice || 0),
      brand,
      image,
      description: description || "",
    });

    await newProduct.save();

    res.status(201).json({
      message: "Thêm sản phẩm thành công",
      product: newProduct,
    });
  } catch (error) {
    console.log("Create product error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.put("/products/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      {
        ...req.body,
        price:
          req.body.price !== undefined ? Number(req.body.price) : req.body.price,
        oldPrice:
          req.body.oldPrice !== undefined
            ? Number(req.body.oldPrice)
            : req.body.oldPrice,
      },
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({
        message: "Không tìm thấy sản phẩm",
      });
    }

    res.json({
      message: "Cập nhật sản phẩm thành công",
      product: updatedProduct,
    });
  } catch (error) {
    console.log("Update product error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.delete("/products/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const deletedProduct = await Product.findByIdAndDelete(id);

    if (!deletedProduct) {
      return res.status(404).json({
        message: "Không tìm thấy sản phẩm",
      });
    }

    res.json({
      message: "Xóa sản phẩm thành công",
    });
  } catch (error) {
    console.log("Delete product error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.post("/orders", async (req, res) => {
  try {
    const { fullName, phone, address, note, items, total, userId } = req.body;

    if (!fullName || !phone || !address) {
      return res.status(400).json({
        message: "Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ",
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Giỏ hàng đang trống",
      });
    }

    const invalidItem = items.find(
      (item) =>
        !item.productId ||
        !item.name ||
        Number(item.price) < 0 ||
        Number(item.quantity) <= 0 ||
        Number(item.subtotal) < 0
    );

    if (invalidItem) {
      return res.status(400).json({
        message: "Có sản phẩm trong giỏ hàng không hợp lệ",
      });
    }

    const normalizedItems = items.map((item) => ({
      productId: String(item.productId),
      name: item.name,
      price: Number(item.price),
      quantity: Number(item.quantity),
      subtotal: Number(item.price) * Number(item.quantity),
    }));

    const calculatedTotal = normalizedItems.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

    const newOrder = new Order({
      userId: userId || null,
      fullName,
      phone,
      address,
      note: note || "",
      items: normalizedItems,
      total: calculatedTotal || Number(total) || 0,
    });

    await newOrder.save();

    res.status(201).json({
      message: "Đặt hàng thành công",
      order: newOrder,
    });
  } catch (error) {
    console.log("Create order error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.get("/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.log("Get orders error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.patch("/orders/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatus = [
      "pending",
      "confirmed",
      "shipping",
      "completed",
      "cancelled",
    ];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        message: "Trạng thái không hợp lệ",
      });
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({
        message: "Không tìm thấy đơn hàng",
      });
    }

    res.json({
      message: "Cập nhật trạng thái thành công",
      order: updatedOrder,
    });
  } catch (error) {
    console.log("Update order status error:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
});

app.get("/seed", async (req, res) => {
  try {
    await Product.deleteMany();

    const sampleProducts = [
      {
        name: "iPhone 15 Pro Max",
        price: 31990000,
        oldPrice: 34990000,
        brand: "Apple",
        image:
          "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80",
        description:
          "Flagship cao cấp, chip mạnh, camera đẹp, pin tốt, phù hợp người thích máy sang và ổn định.",
      },
      {
        name: "Samsung Galaxy S24 Ultra",
        price: 28490000,
        oldPrice: 31490000,
        brand: "Samsung",
        image:
          "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=1200&q=80",
        description:
          "Màn hình đẹp, bút S Pen tiện lợi, camera zoom mạnh, phù hợp học tập và công việc.",
      },
      {
        name: "Xiaomi 14",
        price: 17990000,
        oldPrice: 19990000,
        brand: "Xiaomi",
        image:
          "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=1200&q=80",
        description:
          "Hiệu năng mạnh, giá hợp lý, thiết kế đẹp, phù hợp người thích cấu hình tốt.",
      },
      {
        name: "OPPO Reno 11",
        price: 10990000,
        oldPrice: 12490000,
        brand: "OPPO",
        image:
          "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80",
        description:
          "Thiết kế trẻ trung, chụp ảnh đẹp, dễ dùng, phù hợp nhu cầu phổ thông.",
      },
    ];

    await Product.insertMany(sampleProducts);

    res.send("Seed data xong");
  } catch (error) {
    console.log("Seed error:", error);
    res.status(500).send("Seed lỗi");
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});