import { useEffect, useMemo, useState } from "react";

function App() {
  const brands = ["Tất cả", "Apple", "Samsung", "Xiaomi", "OPPO", "vivo"];

  const [phones, setPhones] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("Tất cả");

  const [showRegister, setShowRegister] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  const [selectedPhone, setSelectedPhone] = useState(null);

  const [currentUser, setCurrentUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);

  const [registerForm, setRegisterForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
  });

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const [orderForm, setOrderForm] = useState({
    fullName: "",
    phone: "",
    address: "",
    note: "",
  });

  useEffect(() => {
    const savedCurrentUser =
      JSON.parse(localStorage.getItem("currentUser")) || null;
    const savedCart = JSON.parse(localStorage.getItem("cart")) || [];
    const savedOrders = JSON.parse(localStorage.getItem("orders")) || [];

    setCurrentUser(savedCurrentUser);
    setCart(savedCart);
    setOrders(savedOrders);

    if (savedCurrentUser) {
      setOrderForm((prev) => ({
        ...prev,
        fullName: savedCurrentUser.fullName || "",
        phone: savedCurrentUser.phone || "",
      }));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("orders", JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    fetch("http://localhost:3000/products")
      .then((res) => res.json())
      .then((data) => {
        setPhones(data);
      })
      .catch((err) => {
        console.log(err);
        alert("Lỗi kết nối API sản phẩm");
      });
  }, []);

  const filteredPhones = useMemo(() => {
    return phones.filter((phone) => {
      const matchBrand =
        selectedBrand === "Tất cả" || phone.brand === selectedBrand;
      const keyword = search.trim().toLowerCase();
      const matchSearch =
        phone.name?.toLowerCase().includes(keyword) ||
        phone.brand?.toLowerCase().includes(keyword);
      return matchBrand && matchSearch;
    });
  }, [phones, search, selectedBrand]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const cartTotal = cart.reduce((sum, item) => {
    return sum + item.price * item.quantity;
  }, 0);

  const formatPrice = (price) => {
    return Number(price || 0).toLocaleString("vi-VN") + "đ";
  };

  const handleRegisterChange = (e) => {
    setRegisterForm({
      ...registerForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleLoginChange = (e) => {
    setLoginForm({
      ...loginForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleOrderChange = (e) => {
    setOrderForm({
      ...orderForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch("http://localhost:3000/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: registerForm.fullName,
          email: registerForm.email,
          password: registerForm.password,
          phone: registerForm.phone,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Đăng ký thất bại");
        return;
      }

      setRegisterForm({
        fullName: "",
        email: "",
        password: "",
        phone: "",
      });

      setShowRegister(false);
      alert(data.message || "Đăng ký thành công");
    } catch (error) {
      alert("Không kết nối được server");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch("http://localhost:3000/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: loginForm.email,
          password: loginForm.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Đăng nhập thất bại");
        return;
      }

      setCurrentUser(data.user);
      localStorage.setItem("currentUser", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);

      setOrderForm((prev) => ({
        ...prev,
        fullName: data.user.fullName || "",
        phone: data.user.phone || "",
      }));

      setLoginForm({
        email: "",
        password: "",
      });

      setShowLogin(false);
      alert(data.message || "Đăng nhập thành công");
    } catch (error) {
      alert("Không kết nối được server");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("currentUser");
    localStorage.removeItem("token");
    alert("Đã đăng xuất.");
  };

  const addToCart = (phone) => {
    const productId = phone._id || phone.id;
    const existingItem = cart.find((item) => item.id === productId);

    if (existingItem) {
      setCart((prev) =>
        prev.map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart((prev) => [
        ...prev,
        {
          id: productId,
          name: phone.name,
          price: phone.price,
          image: phone.image,
          quantity: 1,
        },
      ]);
    }
  };

  const handleBuyNow = (phone) => {
    addToCart(phone);
    document.getElementById("order")?.scrollIntoView({ behavior: "smooth" });
    alert("Đã thêm vào giỏ hàng.");
  };

  const handleOpenDetail = (phone) => {
    setSelectedPhone(phone);
    setShowDetail(true);
  };

  const increaseQuantity = (id) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const decreaseQuantity = (id) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleQuickSelectFromCart = () => {
    if (cart.length === 0) {
      alert("Giỏ hàng đang trống.");
      return;
    }

    setShowCart(false);
    document.getElementById("order")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();

    const { fullName, phone, address, note } = orderForm;

    if (!fullName || !phone || !address) {
      alert("Vui lòng nhập đủ thông tin đặt hàng.");
      return;
    }

    if (cart.length === 0) {
      alert("Giỏ hàng đang trống.");
      return;
    }

    const newOrder = {
      userId: currentUser ? currentUser.id : null,
      fullName,
      phone,
      address,
      note,
      items: cart.map((item) => ({
        productId: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.price * item.quantity,
      })),
      total: cartTotal,
    };

    try {
      const res = await fetch("http://localhost:3000/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newOrder),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Đặt hàng thất bại");
        return;
      }

      const savedOrder = {
        id: data.order?._id || Date.now(),
        ...newOrder,
        createdAt: new Date().toLocaleString("vi-VN"),
        status: "pending",
      };

      setOrders((prev) => [...prev, savedOrder]);
      setCart([]);

      setOrderForm({
        fullName: currentUser?.fullName || "",
        phone: currentUser?.phone || "",
        address: "",
        note: "",
      });

      alert(data.message || "Đặt hàng thành công");
    } catch (error) {
      alert("Không kết nối được server");
    }
  };

  return (
    <div style={{ background: "#f4f7fb", minHeight: "100vh", color: "#111827" }}>
      <header
        style={{
          background: "#0f172a",
          color: "white",
          position: "sticky",
          top: 0,
          zIndex: 1000,
          boxShadow: "0 4px 18px rgba(0,0,0,0.15)",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "14px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "18px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "28px" }}>HuyPhone</h1>
            <p style={{ margin: "4px 0 0", color: "#cbd5e1", fontSize: "13px" }}>
              Điện thoại chính hãng - giá tốt mỗi ngày
            </p>
          </div>

          <nav style={{ display: "flex", gap: "18px", flexWrap: "wrap" }}>
            <a href="#home" style={navLink}>Trang chủ</a>
            <a href="#products" style={navLink}>Sản phẩm</a>
            <a href="#brands" style={navLink}>Thương hiệu</a>
            <a href="#order" style={navLink}>Đặt hàng</a>
            <a href="#contact" style={navLink}>Liên hệ</a>
          </nav>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <a href="tel:0775486811" style={hotlineBtn}>📞 0775486811</a>

            <button style={cartBtn} onClick={() => setShowCart(true)}>
              🛒 Giỏ hàng ({cartCount})
            </button>

            {currentUser ? (
              <>
                <span style={userBadge}>Xin chào, {currentUser.fullName}</span>
                <button style={loginBtn} onClick={handleLogout}>Đăng xuất</button>
              </>
            ) : (
              <>
                <button style={loginBtn} onClick={() => setShowLogin(true)}>
                  Đăng nhập
                </button>
                <button style={registerBtn} onClick={() => setShowRegister(true)}>
                  Đăng ký
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <section
        id="home"
        style={{
          background:
            "linear-gradient(135deg, #0f172a 0%, #1d4ed8 50%, #38bdf8 100%)",
          color: "white",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "60px 20px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "30px",
            alignItems: "center",
          }}
        >
          <div>
            <p
              style={{
                display: "inline-block",
                background: "rgba(255,255,255,0.15)",
                padding: "8px 14px",
                borderRadius: "999px",
                fontWeight: "bold",
                marginBottom: "16px",
              }}
            >
              Flash Sale đến 40%
            </p>

            <h2
              style={{
                fontSize: "52px",
                lineHeight: 1.1,
                margin: "0 0 16px",
              }}
            >
              Web bán điện thoại
              <br />
              <span style={{ color: "#fde68a" }}>chuyên nghiệp, hiện đại</span>
            </h2>

            <p
              style={{
                fontSize: "18px",
                color: "#e2e8f0",
                maxWidth: "540px",
                lineHeight: 1.7,
              }}
            >
              Hỗ trợ mua hàng nhanh, gọi điện trực tiếp, nhắn Zalo, đăng nhập,
              đăng ký tài khoản và đặt hàng như web demo thật.
            </p>

            <div style={{ display: "flex", gap: "14px", marginTop: "24px", flexWrap: "wrap" }}>
              <a href="#products" style={primaryBtn}>Mua ngay</a>
              <a href="tel:0775486811" style={secondaryBtn}>Gọi tư vấn</a>
            </div>
          </div>

          <div>
            <img
              src="https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=1400&q=80"
              alt="hero"
              style={{
                width: "100%",
                borderRadius: "24px",
                boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
                minHeight: "360px",
                objectFit: "cover",
              }}
            />
          </div>
        </div>
      </section>

      <section style={{ background: "white", borderBottom: "1px solid #e5e7eb" }}>
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "18px 20px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
            textAlign: "center",
          }}
        >
          <div style={infoBox}>✅ Hàng chính hãng 100%</div>
          <div style={infoBox}>🚚 Giao hàng toàn quốc</div>
          <div style={infoBox}>💳 Trả góp linh hoạt</div>
          <div style={infoBox}>🛡️ Bảo hành uy tín</div>
        </div>
      </section>

      <section
        id="brands"
        style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 20px 10px" }}
      >
        <h3 style={sectionTitle}>Thương hiệu nổi bật</h3>
        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", marginTop: "20px" }}>
          {brands.map((brand) => (
            <button
              key={brand}
              style={{
                ...brandBtn,
                background: selectedBrand === brand ? "#1d4ed8" : "white",
                color: selectedBrand === brand ? "white" : "#1d4ed8",
              }}
              onClick={() =>
                selectedBrand === brand ? setSelectedBrand("Tất cả") : setSelectedBrand(brand)
              }
            >
              {brand}
            </button>
          ))}
        </div>
      </section>

      <section
        id="products"
        style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 20px 80px" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "20px",
            flexWrap: "wrap",
            marginBottom: "28px",
          }}
        >
          <div>
            <p style={{ color: "#2563eb", fontWeight: "bold", margin: 0 }}>SẢN PHẨM</p>
            <h3 style={{ ...sectionTitle, marginTop: "8px" }}>Điện thoại đang bán chạy</h3>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <input
              placeholder="Tìm điện thoại..."
              style={searchInput}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button style={filterBtn}>
              {selectedBrand === "Tất cả" ? "Tất cả hãng" : selectedBrand}
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "24px",
          }}
        >
          {filteredPhones.map((phone) => (
            <div key={phone._id || phone.id} style={card}>
              <div style={{ position: "relative" }}>
                <img
                  src={phone.image}
                  alt={phone.name}
                  style={{
                    width: "100%",
                    height: "240px",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
                <span style={tag}>{phone.brand}</span>
              </div>

              <div style={{ padding: "18px" }}>
                <h4 style={{ margin: "0 0 10px", fontSize: "24px" }}>{phone.name}</h4>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                    marginBottom: "14px",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: "28px", fontWeight: "bold", color: "#dc2626" }}>
                    {formatPrice(phone.price)}
                  </span>
                  <span style={{ color: "#94a3b8", textDecoration: "line-through" }}>
                    {formatPrice(phone.oldPrice)}
                  </span>
                </div>

                <div style={{ display: "grid", gap: "10px" }}>
                  <button style={buyBtn} onClick={() => handleBuyNow(phone)}>
                    Mua ngay
                  </button>
                  <button style={detailBtn} onClick={() => handleOpenDetail(phone)}>
                    Xem chi tiết
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        id="order"
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "0 20px 80px",
        }}
      >
        <div
          style={{
            background: "white",
            borderRadius: "24px",
            padding: "30px",
            boxShadow: "0 14px 30px rgba(0,0,0,0.08)",
          }}
        >
          <h3 style={{ ...sectionTitle, marginBottom: "20px" }}>Đặt hàng nhanh</h3>

          <form onSubmit={handleSubmitOrder}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "16px",
              }}
            >
              <input
                name="fullName"
                placeholder="Họ và tên"
                style={formInput}
                value={orderForm.fullName}
                onChange={handleOrderChange}
              />
              <input
                name="phone"
                placeholder="Số điện thoại"
                style={formInput}
                value={orderForm.phone}
                onChange={handleOrderChange}
              />
              <input
                name="address"
                placeholder="Địa chỉ nhận hàng"
                style={formInput}
                value={orderForm.address}
                onChange={handleOrderChange}
              />
              <input
                value={cart.length > 0 ? `${cart.length} sản phẩm trong giỏ hàng` : "Giỏ hàng đang trống"}
                style={{ ...formInput, background: "#f8fafc" }}
                readOnly
              />
            </div>

            <textarea
              name="note"
              placeholder="Ghi chú đơn hàng..."
              style={{ ...formInput, width: "100%", marginTop: "16px", minHeight: "110px" }}
              value={orderForm.note}
              onChange={handleOrderChange}
            />

            <div style={{ marginTop: "18px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button type="submit" style={submitBtn}>Đặt hàng ngay</button>
              <a href="tel:0775486811" style={callOrderBtn}>Gọi đặt hàng</a>
            </div>
          </form>

          {orders.length > 0 && (
            <div style={{ marginTop: "28px" }}>
              <h4 style={{ marginBottom: "14px" }}>Đơn hàng gần đây</h4>
              <div style={{ display: "grid", gap: "12px" }}>
                {orders.slice(-3).reverse().map((order) => (
                  <div key={order.id} style={orderCard}>
                    <strong>Đơn hàng #{order.id}</strong>
                    <p style={orderText}>Khách: {order.fullName}</p>
                    <p style={orderText}>SĐT: {order.phone}</p>
                    <p style={orderText}>
                      Sản phẩm: {order.items?.map((item) => `${item.name} x${item.quantity}`).join(", ")}
                    </p>
                    <p style={orderText}>Tổng tiền: {formatPrice(order.total)}</p>
                    <p style={orderText}>Thời gian: {order.createdAt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section
        style={{
          background: "#0f172a",
          color: "white",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "40px 20px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "24px",
          }}
        >
          <div>
            <h3 style={{ marginTop: 0 }}>Ưu đãi hôm nay</h3>
            <p style={{ color: "#cbd5e1", lineHeight: 1.7 }}>
              Giảm giá trực tiếp, hỗ trợ thu cũ đổi mới, trả góp linh hoạt và giao
              hàng tận nơi.
            </p>
          </div>
          <div>
            <h3 style={{ marginTop: 0 }}>Hotline bán hàng</h3>
            <p style={{ color: "#fde68a", fontSize: "24px", fontWeight: "bold" }}>
              0775486811
            </p>
          </div>
          <div>
            <h3 style={{ marginTop: 0 }}>Hỗ trợ khách hàng</h3>
            <p style={{ color: "#cbd5e1" }}>
              Tư vấn mua máy, bảo hành, đăng ký tài khoản và đặt hàng online.
            </p>
          </div>
        </div>
      </section>

      <footer
        id="contact"
        style={{
          background: "white",
          borderTop: "1px solid #e5e7eb",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "40px 20px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "20px",
          }}
        >
          <div>
            <h3>HuyPhone</h3>
            <p>Web bán điện thoại hiện đại, có thể phát triển thành hệ thống thật.</p>
          </div>
          <div>
            <h4>Liên kết</h4>
            <p>Trang chủ</p>
            <p>Sản phẩm</p>
            <p>Giỏ hàng</p>
            <p>Đăng ký</p>
          </div>
          <div>
            <h4>Liên hệ</h4>
            <p>Đà Nẵng, Việt Nam</p>
            <p>0775486811</p>
            <p>zalo.me/0775486811</p>
          </div>
          <div>
            <h4>Hỗ trợ</h4>
            <p>Chính sách bảo hành</p>
            <p>Hướng dẫn mua hàng</p>
            <p>Chính sách đổi trả</p>
          </div>
        </div>
      </footer>

      <a href="tel:0775486811" style={floatingCall}>📞</a>
      <a
        href="https://zalo.me/0775486811"
        target="_blank"
        rel="noreferrer"
        style={floatingZalo}
      >
        Zalo
      </a>

      {showRegister && (
        <div style={overlay}>
          <div style={modal}>
            <div style={modalHeader}>
              <h3 style={{ margin: 0 }}>Đăng ký tài khoản</h3>
              <button style={closeBtn} onClick={() => setShowRegister(false)}>✕</button>
            </div>

            <form onSubmit={handleRegister} style={{ display: "grid", gap: "12px" }}>
              <input
                name="fullName"
                placeholder="Họ và tên"
                style={formInput}
                value={registerForm.fullName}
                onChange={handleRegisterChange}
              />
              <input
                name="email"
                type="email"
                placeholder="Email"
                style={formInput}
                value={registerForm.email}
                onChange={handleRegisterChange}
              />
              <input
                name="phone"
                placeholder="Số điện thoại"
                style={formInput}
                value={registerForm.phone}
                onChange={handleRegisterChange}
              />
              <input
                name="password"
                type="password"
                placeholder="Mật khẩu"
                style={formInput}
                value={registerForm.password}
                onChange={handleRegisterChange}
              />

              <button type="submit" style={submitBtn}>Tạo tài khoản</button>
            </form>
          </div>
        </div>
      )}

      {showLogin && (
        <div style={overlay}>
          <div style={modal}>
            <div style={modalHeader}>
              <h3 style={{ margin: 0 }}>Đăng nhập</h3>
              <button style={closeBtn} onClick={() => setShowLogin(false)}>✕</button>
            </div>

            <form onSubmit={handleLogin} style={{ display: "grid", gap: "12px" }}>
              <input
                name="email"
                type="email"
                placeholder="Email"
                style={formInput}
                value={loginForm.email}
                onChange={handleLoginChange}
              />
              <input
                name="password"
                type="password"
                placeholder="Mật khẩu"
                style={formInput}
                value={loginForm.password}
                onChange={handleLoginChange}
              />

              <button type="submit" style={submitBtn}>Đăng nhập</button>
            </form>
          </div>
        </div>
      )}

      {showCart && (
        <div style={overlay}>
          <div style={{ ...modal, maxWidth: "700px" }}>
            <div style={modalHeader}>
              <h3 style={{ margin: 0 }}>Giỏ hàng</h3>
              <button style={closeBtn} onClick={() => setShowCart(false)}>✕</button>
            </div>

            {cart.length === 0 ? (
              <p>Chưa có sản phẩm nào trong giỏ hàng.</p>
            ) : (
              <>
                <div style={{ display: "grid", gap: "14px" }}>
                  {cart.map((item) => (
                    <div key={item.id} style={cartItem}>
                      <img src={item.image} alt={item.name} style={cartImage} />
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: "0 0 8px" }}>{item.name}</h4>
                        <p style={{ margin: 0, fontWeight: "bold", color: "#dc2626" }}>
                          {formatPrice(item.price)}
                        </p>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <button style={qtyBtn} onClick={() => decreaseQuantity(item.id)}>-</button>
                        <span>{item.quantity}</span>
                        <button style={qtyBtn} onClick={() => increaseQuantity(item.id)}>+</button>
                      </div>

                      <button style={deleteBtn} onClick={() => removeCartItem(item.id)}>
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: "20px", borderTop: "1px solid #e5e7eb", paddingTop: "16px" }}>
                  <h4 style={{ margin: "0 0 14px" }}>
                    Tổng cộng: <span style={{ color: "#dc2626" }}>{formatPrice(cartTotal)}</span>
                  </h4>

                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button style={submitBtn} onClick={handleQuickSelectFromCart}>
                      Đi tới đặt hàng
                    </button>
                    <button
                      style={detailBtn}
                      onClick={() => {
                        setCart([]);
                        setShowCart(false);
                      }}
                    >
                      Xóa toàn bộ giỏ hàng
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showDetail && selectedPhone && (
        <div style={overlay}>
          <div style={{ ...modal, maxWidth: "760px" }}>
            <div style={modalHeader}>
              <h3 style={{ margin: 0 }}>Chi tiết sản phẩm</h3>
              <button style={closeBtn} onClick={() => setShowDetail(false)}>✕</button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "18px",
                alignItems: "start",
              }}
            >
              <img
                src={selectedPhone.image}
                alt={selectedPhone.name}
                style={{
                  width: "100%",
                  borderRadius: "18px",
                  objectFit: "cover",
                  minHeight: "260px",
                }}
              />

              <div>
                <h2 style={{ marginTop: 0 }}>{selectedPhone.name}</h2>
                <p style={{ fontSize: "28px", color: "#dc2626", fontWeight: "bold", margin: "10px 0" }}>
                  {formatPrice(selectedPhone.price)}
                </p>
                <p style={{ color: "#64748b", textDecoration: "line-through", marginTop: 0 }}>
                  {formatPrice(selectedPhone.oldPrice)}
                </p>
                <p style={{ lineHeight: 1.7 }}>{selectedPhone.description}</p>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "18px" }}>
                  <button
                    style={buyBtn}
                    onClick={() => {
                      handleBuyNow(selectedPhone);
                      setShowDetail(false);
                    }}
                  >
                    Mua ngay
                  </button>
                  <button style={detailBtn} onClick={() => setShowDetail(false)}>
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const navLink = {
  color: "white",
  textDecoration: "none",
  fontWeight: "600",
};

const hotlineBtn = {
  background: "#22c55e",
  color: "white",
  textDecoration: "none",
  padding: "10px 16px",
  borderRadius: "10px",
  fontWeight: "bold",
};

const cartBtn = {
  background: "#1d4ed8",
  color: "white",
  border: "none",
  padding: "10px 16px",
  borderRadius: "10px",
  fontWeight: "bold",
  cursor: "pointer",
};

const loginBtn = {
  background: "white",
  color: "#0f172a",
  border: "none",
  padding: "10px 16px",
  borderRadius: "10px",
  fontWeight: "bold",
  cursor: "pointer",
};

const registerBtn = {
  background: "#f59e0b",
  color: "white",
  border: "none",
  padding: "10px 16px",
  borderRadius: "10px",
  fontWeight: "bold",
  cursor: "pointer",
};

const primaryBtn = {
  background: "white",
  color: "#0f172a",
  textDecoration: "none",
  padding: "14px 22px",
  borderRadius: "12px",
  fontWeight: "bold",
};

const secondaryBtn = {
  background: "transparent",
  color: "white",
  textDecoration: "none",
  padding: "14px 22px",
  borderRadius: "12px",
  fontWeight: "bold",
  border: "1px solid rgba(255,255,255,0.4)",
};

const infoBox = {
  background: "#f8fafc",
  padding: "14px",
  borderRadius: "12px",
  fontWeight: "600",
};

const sectionTitle = {
  margin: 0,
  fontSize: "34px",
};

const brandBtn = {
  background: "white",
  border: "1px solid #dbeafe",
  color: "#1d4ed8",
  padding: "12px 18px",
  borderRadius: "999px",
  fontWeight: "bold",
  cursor: "pointer",
};

const searchInput = {
  padding: "12px 14px",
  borderRadius: "12px",
  border: "1px solid #cbd5e1",
  minWidth: "220px",
};

const filterBtn = {
  background: "#0f172a",
  color: "white",
  border: "none",
  padding: "12px 18px",
  borderRadius: "12px",
  fontWeight: "bold",
  cursor: "pointer",
};

const card = {
  background: "white",
  borderRadius: "22px",
  overflow: "hidden",
  boxShadow: "0 14px 30px rgba(0,0,0,0.08)",
};

const tag = {
  position: "absolute",
  top: "14px",
  left: "14px",
  background: "#111827",
  color: "white",
  padding: "6px 12px",
  borderRadius: "999px",
  fontSize: "12px",
  fontWeight: "bold",
};

const buyBtn = {
  width: "100%",
  padding: "13px",
  background: "#dc2626",
  color: "white",
  border: "none",
  borderRadius: "12px",
  fontWeight: "bold",
  cursor: "pointer",
};

const detailBtn = {
  width: "100%",
  padding: "13px",
  background: "#0f172a",
  color: "white",
  border: "none",
  borderRadius: "12px",
  fontWeight: "bold",
  cursor: "pointer",
};

const formInput = {
  padding: "14px 16px",
  borderRadius: "12px",
  border: "1px solid #cbd5e1",
  fontSize: "15px",
};

const submitBtn = {
  background: "#dc2626",
  color: "white",
  border: "none",
  padding: "14px 22px",
  borderRadius: "12px",
  fontWeight: "bold",
  cursor: "pointer",
};

const callOrderBtn = {
  background: "#16a34a",
  color: "white",
  textDecoration: "none",
  padding: "14px 22px",
  borderRadius: "12px",
  fontWeight: "bold",
};

const floatingCall = {
  position: "fixed",
  right: "20px",
  bottom: "84px",
  width: "52px",
  height: "52px",
  background: "#22c55e",
  color: "white",
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textDecoration: "none",
  fontSize: "24px",
  boxShadow: "0 10px 24px rgba(0,0,0,0.2)",
};

const floatingZalo = {
  position: "fixed",
  right: "20px",
  bottom: "20px",
  background: "#0ea5e9",
  color: "white",
  padding: "14px 16px",
  borderRadius: "999px",
  textDecoration: "none",
  fontWeight: "bold",
  boxShadow: "0 10px 24px rgba(0,0,0,0.2)",
};

const overlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.55)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "20px",
  zIndex: 2000,
};

const modal = {
  width: "100%",
  maxWidth: "520px",
  background: "white",
  borderRadius: "20px",
  padding: "22px",
  boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
  maxHeight: "90vh",
  overflowY: "auto",
};

const modalHeader = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  marginBottom: "18px",
};

const closeBtn = {
  border: "none",
  background: "#e2e8f0",
  width: "36px",
  height: "36px",
  borderRadius: "50%",
  cursor: "pointer",
  fontWeight: "bold",
};

const userBadge = {
  background: "rgba(255,255,255,0.1)",
  padding: "8px 12px",
  borderRadius: "999px",
  fontSize: "13px",
  color: "#e2e8f0",
};

const cartItem = {
  display: "flex",
  gap: "14px",
  alignItems: "center",
  border: "1px solid #e5e7eb",
  borderRadius: "16px",
  padding: "12px",
  flexWrap: "wrap",
};

const cartImage = {
  width: "86px",
  height: "86px",
  borderRadius: "12px",
  objectFit: "cover",
};

const qtyBtn = {
  border: "none",
  background: "#e2e8f0",
  width: "30px",
  height: "30px",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: "bold",
};

const deleteBtn = {
  border: "none",
  background: "#fee2e2",
  color: "#dc2626",
  padding: "10px 14px",
  borderRadius: "10px",
  cursor: "pointer",
  fontWeight: "bold",
};

const orderCard = {
  background: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: "16px",
  padding: "14px",
};

const orderText = {
  margin: "6px 0",
  color: "#475569",
};

export default App;