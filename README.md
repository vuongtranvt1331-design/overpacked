<a href="https://vuongtranvt1331-design.github.io/overpacked/"><img src="Overpacked-Logo.png" alt="Overpacked" width="640"></a>

[**Chơi Overpacked trên trình duyệt**](https://vuongtranvt1331-design.github.io/overpacked/)

Cùng chuyển đồ qua 10 căn nhà, xoay sofa qua cửa hẹp và xếp hàng lên xe. Bạn có thể chơi một mình, dùng chung bàn phím hoặc mời bạn bè bằng mã phòng.

- Trên điện thoại, xoay ngang máy rồi vào nhà để cần ảo và các nút cảm ứng tự hiện.
- Trên iPhone, mở game trong Safari, chọn **Chia sẻ → Thêm vào Màn hình chính**, bật **Mở dưới dạng ứng dụng web** nếu có, rồi bấm **Thêm**. Mở lại từ biểu tượng hộp chữ O khi có mạng để máy lưu đủ dữ liệu cho lần chơi ngoại tuyến.
- Trên máy tính, dùng WASD để đi, E để nắm, F để ném ngay theo hướng đang nhìn, Q để xoay và phím cách để nhảy. Người thứ hai dùng các phím mũi tên, O, P, U và I.
- Muốn chơi trên hai thiết bị, mở game trên cả hai máy, chọn **Chơi qua mã** rồi tạo hoặc nhập mã phòng.
- Chọn **Tập chơi** để xem một lượt mẫu hoặc tự thử mà không ảnh hưởng tới tiến độ. Tiến độ lưu trong trình duyệt của bạn.

## Dựng game

Kho chứa mã nguồn trong `src/` và bản chơi trên GitHub Pages trong `docs/`. Từ thư mục `src/`, dùng Node.js 20 trở lên và chạy các lệnh sau để kiểm tra và dựng bản chơi cục bộ.

```sh
npm ci
npm test
npm run build
```

Mở `src/Overpacked.html` sau khi dựng. Xem [hướng dẫn chơi và phát triển](HUONG-DAN.md) và [ghi công thư viện, âm nhạc](LICENSES/).

Nhạc **Monkeys Spinning Monkeys** của [Kevin MacLeod](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011) được sử dụng theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
