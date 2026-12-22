<a href="https://vuongtranvt1331-design.github.io/overpacked/"><img src="Overpacked-Logo.png" alt="Overpacked" width="640"></a>

[**Chơi Overpacked trên trình duyệt**](https://vuongtranvt1331-design.github.io/overpacked/)

Cùng chuyển đồ qua 10 căn nhà, xoay sofa qua cửa hẹp và xếp hàng lên xe. Bạn có thể chơi một mình, dùng chung bàn phím hoặc mời bạn bè bằng mã phòng.

- Trên điện thoại dọc, chỉ trang hướng dẫn xoay máy được tải. Sau khi xoay ngang, trình duyệt mới tải game. Khi vào một nhà, **OVER** đứng yên trong khi xe **PACKED** chạy khỏi màn hình.
- Hoạt cảnh tự chạy khi máy đã nằm ngang. Nếu trình duyệt chặn tiếng, chạm vào hoạt cảnh để bật âm thanh. Chạm logo ở menu để xem lại cảnh xe lùi về ghép với **OVER**.
- Vào **Nhân vật** trên menu chính để chọn ngoại hình cho người 1 và người 2. Chọn **Cài đặt** ở hàng dưới để chỉnh âm thanh và cách điều khiển.
- Bấm **Bắt đầu chơi** rồi chọn **Chơi đơn**, **Chơi đôi** trên cùng bàn phím hoặc **Co-op** qua mã phòng. Lái xe bằng WASD, các phím mũi tên hoặc cần ảo. Chạm số nhà để xe tự lái. Đưa đầu xe vào cổng có mũi tên để nhận nhiệm vụ. Bấm V xem toàn khu.
- Trên điện thoại, xoay ngang máy rồi vào nhà để cần ảo và các nút cảm ứng tự hiện.
- Trên iPhone, mở game trong Safari, chọn **Chia sẻ → Thêm vào Màn hình chính**, bật **Mở dưới dạng ứng dụng web** nếu có, rồi bấm **Thêm**. Mở lại từ biểu tượng hộp chữ O khi có mạng để máy lưu đủ dữ liệu cho lần chơi ngoại tuyến.
- Trên máy tính, dùng WASD để đi, E để nắm, F để ném ngay theo hướng đang nhìn, Q để xoay và phím cách để nhảy. Người thứ hai dùng các phím mũi tên, O, P, U và I.
- Nhà 01 cần 15, 20 rồi 25 món trong 5:00, 4:45 và 4:31. Mỗi nhà có hạn riêng. Chỉ cần đạt Đồng ở lượt đầu để mở nhà tiếp theo. Lượt chơi tự kết thúc khi giao đủ hàng hoặc hết giờ.
- Huy chương Đồng, Bạc và Vàng tương ứng 1, 2 và 3 sao. Để lấy thêm 2 sao, giao 3 bình hoa sao vàng và làm thử thách của nhà trước món cuối.
- Đi sát món đồ rồi bấm Nắm. Khi tay trống, bấm Vả gần cửa sổ để đập kính hoặc hướng vào giữa cửa và bấm Nhảy để lao qua nếu bên kia có chỗ đáp.
- Mỗi lượt mới thêm 5 món và giảm khoảng 5% thời gian. Khoang xe giữ nguyên, hãy ném chồng kiện nhỏ lên món lớn.
- Đồ nhẹ có thể trượt hoặc ngã khi bị vả. Màn hình ném đi có thể nằm úp. Đặt đồ nhỏ gần tâm kiện lớn để chồng hàng đứng vững.
- Mở **Nhiệm vụ** bằng phím M để kiểm tra từng món hàng. Bấm V hoặc chạm biểu tượng dưới Nhiệm vụ để đổi góc nhìn. Nút tạm dừng ở góc trên bên trái. Nhấn Esc để tạm dừng, chỉnh âm thanh hoặc về menu chính.
- Muốn chơi trên hai thiết bị, mở game trên cả hai máy, chọn **Bắt đầu chơi → Co-op**. Mỗi người chọn nhân vật trên máy mình rồi tạo hoặc nhập mã phòng. Chọn **Cùng lái xe qua khu phố 3D** để đi chung. Khi chủ phòng thả phím, bạn cùng chơi có thể lái xe. Cả hai trình duyệt đều lưu tiến độ. Để chơi tiếp từ một máy, chọn **Dùng bản lưu** trên máy ấy rồi tạo phòng mới.
- Chọn **Hướng dẫn** để xem một lượt mẫu hoặc tự thử mà không ảnh hưởng tới tiến độ. Tiến độ lưu trong trình duyệt của bạn.

## Dựng game

Kho chứa mã nguồn trong `src/` và bản chơi trên GitHub Pages trong `docs/`. Từ thư mục `src/`, dùng Node.js 20 trở lên và chạy các lệnh sau để kiểm tra và dựng bản chơi cục bộ.

```sh
npm ci
npm test
npm run build
```

Mở `src/Overpacked.html` sau khi dựng. Xem [hướng dẫn chơi và phát triển](HUONG-DAN.md) và [ghi công thư viện, âm nhạc](LICENSES/).

Đoạn giới thiệu 152 Studio dài 6,5 giây. Hai xe đẩy chuyền thùng hàng qua logo trước khi hiện chữ **Present**. Chọn **Bỏ qua** để vào thẳng menu. Phông chữ dùng bản rút gọn của [Press Start 2P](LICENSES/StudioPixel-OFL.txt).

Tiếng xe được phối từ [ba bản thu CC0](LICENSES/Engine.txt) cùng tiếng báo lùi và tiếng khớp nối tổng hợp.

Bản chơi dùng AAC stereo. Tệp MP3 gốc được giữ trong `src/`. Nhạc **Monkeys Spinning Monkeys** của [Kevin MacLeod](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011) được sử dụng theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
