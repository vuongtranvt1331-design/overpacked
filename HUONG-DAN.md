# Overpacked

## Mở trò chơi

Giải nén toàn bộ gói rồi mở **Overpacked.html** bằng trình duyệt hỗ trợ JavaScript và WebGL 2. Bạn có thể chơi ngoại tuyến ngay trên máy, không cần khởi động máy chủ. Trên thiết bị cảm ứng, hãy **xoay màn hình ngang**. Cần ảo và các nút thao tác tự hiện khi vào nhà. Có thể vừa kéo cần vừa bấm nút bằng ngón khác. Nếu điện thoại chỉ mở bản xem trước, chọn mở bằng trình duyệt hoặc truy cập bản đã đăng lên web.

Khi xoay ngang điện thoại, hoạt cảnh tự chạy ngay khi tệp game tải xong. Hai xe đẩy chuyền thùng hàng qua logo 152 Studio, sau đó hiện dòng **Present**. Phần mở đầu này dài 6,5 giây và không có âm thanh. Tiếp theo là hoạt cảnh xe Overpacked nổ máy. Nếu trình duyệt chặn âm thanh, bạn có thể chạm vào hoạt cảnh để nghe phần tiếng còn lại. Chữ **OVER** đứng yên khi xe **PACKED** chạy đi. Khi chuyển sang menu, cả cụm **OVER** nằm ở góc trái để xe lùi về ghép thành logo. Bấm **Bỏ qua** để vào menu ngay, hoặc chạm logo trong menu để xem lại riêng phần xe Overpacked. Nếu máy đang bật giảm chuyển động, game tự bỏ qua hoạt cảnh lần đầu.

### Cài lên màn hình chính

Mở [Overpacked](https://vuongtranvt1331-design.github.io/overpacked/) rồi chạm **Cài game**. Khi mở lần đầu trên điện thoại dọc, bạn chỉ thấy hướng dẫn xoay máy. Xoay ngang để bắt đầu tải logo, âm thanh và trò chơi, rồi chạm **Cài game**.

- **iPhone hoặc iPad**. Trong Safari, chọn **Chia sẻ → Thêm vào Màn hình chính**. Bật **Mở dưới dạng ứng dụng web** nếu có, rồi bấm **Thêm**. [Hướng dẫn của Apple](https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/ios).
- **Android**. Trong Chrome, bấm **Cài game** và xác nhận. Nếu không hiện hộp thoại, mở menu **⋮** và chọn **Thêm vào Màn hình chính**.

Mở biểu tượng hộp chữ O lần đầu khi đang có mạng để ứng dụng lưu đủ mười nhà, nhạc và lượt chơi mẫu. Sau đó có thể chơi đơn hoặc dùng chung bàn phím khi mất mạng, miễn là trình duyệt còn giữ dữ liệu. Chơi qua mã Internet vẫn cần kết nối. Khi có bản mới, hãy đóng game trên cả hai máy rồi mở lại khi có mạng.

Giữ nguyên các tệp sau trong cùng một thư mục khi sao chép trò chơi.

```text
Overpacked.html
manifest.webmanifest
sw.js
assets/
  apple-touch-icon.png
  icon-192.png
  icon-512.png
  icon-maskable.png
  overpacked.js
  district.js
  tour.js
  monkeys.m4a
levels/
  01.js … 10.js
```

Mỗi khi vào một nhà, **OVER** giữ nguyên vị trí, chỉ xe **PACKED** chạy khỏi màn hình trong lúc game tải tệp nhà. Mô hình khu phố được nạp từ `assets/district.js`. Khi đổi cảnh, game giải phóng các mô hình của cảnh trước và chỉ dựng căn nhà đang chơi. Trình duyệt có thể giữ các tệp trên đĩa để dùng ngoại tuyến. Nếu gặp lỗi mở nhà, kiểm tra tệp tương ứng trong `levels/`. Nếu thiếu lượt chơi mẫu, kiểm tra `assets/tour.js`.

## Chuyến đầu tiên

Trên menu chính, vào **Nhân vật**, chọn **Người 1** hoặc **Người 2**, chạm vào ảnh nhân vật rồi bấm **Xác nhận**. Nếu chọn trùng, hai người đổi ngoại hình cho nhau. Trò chơi lưu cặp nhân vật trên thiết bị. Trong Co-op, mỗi người chọn nhân vật trên máy của mình khi tạo hoặc vào phòng. Cả hai có thể chọn cùng một ngoại hình. Lựa chọn mới cũng áp dụng khi tiếp tục bản lưu qua mã phòng.

Nút **Cài đặt** nằm dưới **Bắt đầu chơi**. Nút **Cài game** nằm cạnh **Cài đặt** trên điện thoại khi trang có thể hướng dẫn cài đặt.

1. Chọn **Hướng dẫn → Xem chơi mẫu · Phối hợp đôi** để xem hai nhân vật chuyển hàng ở nhà 01. Chọn **Tự tập chơi** để tập cùng bạn trên một bàn phím. Cả hai lượt đều dùng chế độ chơi đôi và không lưu sao hay mở khóa nhà mới.
2. Chọn **Bắt đầu chơi** rồi chọn **Chơi đơn** cho một người, **Chơi đôi** để dùng chung bàn phím hoặc **Co-op** để kết nối hai máy qua mã phòng. Dùng WASD, phím mũi tên hoặc cần ảo để lái xe. Đưa đầu xe vào cổng có mũi tên vàng để nhận nhiệm vụ. Bấm **V** hoặc chạm nút góc trên bên phải để xem toàn khu. Chạm số nhà để xe tự lái, điều khiển bằng tay để đổi hướng.
3. Khi xe đến nhà, chọn lượt đã mở, xem danh sách hàng và thử thách riêng rồi nhấn **Vào nhà**. Để đổi chế độ, về menu chính và bấm **Bắt đầu chơi**. Nếu đang có một lượt chơi dở trên máy, bạn cũng có thể chọn **Chơi tiếp** tại đây.
4. Với cài đặt mặc định, đến sát thùng giấy, bấm **E** một lần rồi đi qua cửa lớn bên phải. Bê thùng qua hết dốc. Khi đáy thùng đã ở trên sàn gỗ, bấm **E** lần nữa để đặt nhẹ. Đợi thùng nằm yên trong xe để được tính điểm.

## Chơi qua mã phòng

Mỗi máy dùng một trình duyệt. Có thể ghép máy tính với máy tính, điện thoại hoặc máy tính bảng. Xoay ngang điện thoại. Cả hai máy cần mở cùng phiên bản và cùng cách kết nối.

1. Cả hai người vào **Bắt đầu chơi → Co-op** từ menu chính. Mỗi người bấm ảnh nhân vật mình muốn chơi trên máy của mình.
2. Chủ phòng chọn nhà đã mở, **Cùng lái xe qua khu phố 3D** hoặc một bản lưu. Khi cùng lái, chủ phòng điều khiển trước. Người kia có thể lái khi chủ phòng thả phím hoặc cần ảo. Khi đã chọn điểm bắt đầu, bấm **Tạo phòng · P1**. Chia sẻ riêng mã sáu ký tự cho bạn cùng chơi.
3. Người còn lại nhập mã và bấm **Vào phòng · P2**. Hai máy tự bắt đầu khi kết nối thành công.
4. Mỗi người dùng **WASD, E, F, Q, Space** hoặc các nút cảm ứng trên máy mình. Cả hai cùng dùng **E** để nắm, **F** để lấy đà và ném, **Q** để xoay. Mỗi máy có thể chọn kiểu bấm riêng. Khi khiêng đồ nặng, hai người cùng lấy đà rồi một trong hai người chọn nhịp ném.

Cả hai người đều có thể tạm dừng hoặc tiếp tục cho cả nhóm. Chọn **Rời phòng** để kết thúc phiên của cả hai. Sau khi hoàn thành một nhà, chủ phòng có thể chọn **Cùng về khu phố** để cả hai đi tiếp. Mỗi bên lưu số sao tốt nhất, thời gian nhanh nhất và nhà tiếp theo đã mở.

### Chơi tiếp trên hai máy

Từ lúc bắt đầu chuyển đồ, máy chủ gửi vị trí nhân vật, đồ đạc, đồng hồ và trạng thái căn nhà cho máy kia. Cả hai trình duyệt tự lưu lượt chơi đôi gần nhất khoảng 1,7 giây một lần và khi tạm dừng. Để đổi chủ phòng, trên máy có bản lưu hãy mở **Bắt đầu chơi → Co-op → Dùng bản lưu → Tạo phòng · P1**. Người còn lại nhập mã mới. Hai người cũng có thể chọn **Chơi tiếp · Cùng máy** để dùng chung bàn phím.

Bản lưu nằm trong trình duyệt trên từng máy. Hãy mở lại cùng địa chỉ trong cùng hồ sơ trình duyệt. Xóa dữ liệu trang hoặc thoát phiên riêng tư có thể làm mất tiến độ. Đồ đang cầm hoặc đang bay khi lưu sẽ được đặt xuống an toàn khi vào lại. Máy chủ tính vật lý chung, từng máy tự vẽ hình. Khi chơi LAN, một máy có thể cung cấp các tệp game cho cả hai.

**Chơi qua Internet** dùng nút trong game từ bản HTML hoặc web. Chỉ khi tạo hoặc tham gia, PeerJS và STUN mới được gọi để tìm nhau và mở kênh WebRTC trực tiếp giữa hai máy. Không cần camera hay micro. Mạng chặn kết nối trực tiếp có thể làm ghép phòng thất bại. Bản này không dùng máy chủ chuyển tiếp TURN. Nếu tạo phòng mới hãy gửi lại mã mới.

**Chơi trong cùng mạng Wi-Fi** có thể chạy ngoại tuyến. Trên máy tính có Node.js 18 trở lên, chạy **Choi-LAN.cmd** trong thư mục đã giải nén trên Windows hoặc `node lan.mjs` trên macOS và Linux. Giữ cửa sổ đó mở. Hai máy truy cập địa chỉ hiển thị trong cửa sổ, có đuôi `/Overpacked.html?lan=1`. Dùng địa chỉ mạng của máy chủ trên điện thoại, còn `127.0.0.1` chỉ dùng trên chính máy chủ. Khi cả hai cùng thấy **Cùng Wi-Fi · LAN**, tạo và nhập mã như trên. Chỉ chạy trên mạng tin cậy. Nếu không vào được trang, kiểm tra hai máy có cùng mạng và mạng có chặn thiết bị kết nối nhau hay không. Dừng bằng Ctrl+C. Máy chủ chỉ phục vụ các tệp game và giới thiệu hai máy với nhau. Máy P1 tính va chạm và điểm rồi gửi trạng thái cho máy P2.

## Điều khiển

Mở **Cài đặt** từ menu chính hoặc khi tạm dừng. Bạn có thể chọn riêng cách bấm cho **Nắm**, **Ném** và **Xoay**. Cả ba mặc định là **Bấm một lần**. Các lựa chọn áp dụng cho phím và nút cảm ứng.

| Thao tác | Bấm một lần | Bấm giữ |
| --- | --- | --- |
| Nắm | Bấm để nắm, bấm lại để đặt. | Giữ trong lúc bê, thả để đặt. |
| Ném | Bấm để ném ngay. Nếu cùng khiêng, cả hai bấm lấy đà rồi một người bấm lại để ném. | Giữ để ngắm hoặc lấy đà, thả để ném. |
| Xoay | Bấm để bắt đầu xoay, bấm lại để dừng. | Giữ để xoay, thả khi đạt góc mong muốn. |

Với **Bấm một lần**, bạn có thể nhấc tay khỏi phím ngay sau lần bấm đầu. Giữ nguyên phím không kích hoạt lần bấm thứ hai. **Nhảy** và **Vả** vẫn thực hiện một lần mỗi khi bấm.

Hai người dùng chung bàn phím sẽ dùng chung ba lựa chọn. Khi chơi qua mã phòng, mỗi máy dùng cài đặt của mình. Nếu được phép lưu dữ liệu, trình duyệt ghi nhớ lựa chọn trên máy đó bằng `localStorage`.

### Phím và nút cảm ứng

Hai cột người chơi dưới đây dành cho chế độ dùng chung bàn phím. Khi chơi qua mã, cả hai máy đều dùng cột **Người 1** hoặc nút cảm ứng tương ứng.

| Thao tác | Người 1 | Người 2 | Màn hình cảm ứng |
| --- | --- | --- | --- |
| Di chuyển hoặc chỉnh hướng khi ngắm | WASD | Phím mũi tên | Kéo cần ảo |
| Nắm, cùng bê hoặc đặt | E | O | Nắm, Cùng bê hoặc Đặt |
| Ném ngay hoặc cùng lấy đà | F | P | Ném |
| Vả khi tay trống | F | P | Vả |
| Xoay món đồ đang nắm | Q | U | Xoay |
| Nhảy | Space | I | Nhảy |

Nhấn **Nhiệm vụ** ở góc trên bên phải hoặc **M** để xem hàng còn thiếu, đồ đang bê, thời gian và thử thách của nhà. Đóng bảng để chơi tiếp. Khi chơi qua mã, bảng này tạm dừng cả hai máy.

**Tạm dừng** nằm ở góc trên bên trái. Biểu tượng **Toàn cảnh** nằm sát bên phải, ngay dưới bảng Nhiệm vụ. Trong **Tạm dừng**, bạn có thể bật hoặc tắt toàn bộ âm thanh, chỉnh riêng âm lượng nhạc và trở về menu chính. Mỗi trình duyệt ghi nhớ âm thanh của mình. Rời phòng sẽ đưa cả hai người về menu chính.

Dùng **V** hoặc nút **Toàn cảnh** để chuyển góc nhìn, **Esc** để tạm dừng và **R** để chơi lại. Khi chơi đơn, bạn cũng có thể di chuyển bằng phím mũi tên.

### Giơ tay, ôm và kéo nhau

Đến sát vị trí cầm. Nếu còn cách một bước ngắn và lối trống, nhân vật sẽ tự bước tới khi bạn bấm Nắm. Nếu quá xa, tay chỉ giơ lên chờ. Đi tiếp tới khi chạm món đồ. Một bức tường hoặc món hàng khác chắn trước mặt sẽ ngăn bạn nắm.

- Ở menu chính, chọn **Hướng dẫn → Tự tập chơi**. Để P1 đứng yên rồi bấm **O** cho P2 ôm P1. Dùng phím mũi tên để kéo bạn. Nếu P1 đi ngược lại bằng WASD, hai người sẽ giằng co. Bấm **O** lần nữa để buông. Nếu dùng **Bấm giữ**, nhả phím để buông.
- Bấm **Nắm** khi tay trống và xung quanh không có món nào trong tầm với. Nhân vật giơ tay chờ. Đi tới món đồ để tự nắm hoặc bước sát đồng đội để ôm. Tường, kính và đồ chắn lối sẽ ngăn hai người nắm xuyên qua.
- Với kiện nhỏ, hai người có thể nắm từ hai phía sau khi một người đã nhấc lên. Đi cùng hướng để kéo đi, ngược hướng để giằng co, lệch hướng để xoay món đồ. Khi một người buông trước, người kia tiếp tục bê món nhẹ. Khi cùng lấy đà, chỉ một người cần ra lệnh ném.
- Khi chơi bằng mã phòng, chọn **Tạm dừng → Điều khiển trên máy này** để đổi riêng cách bấm trên từng thiết bị.

### Tốc độ khi bê đồ

Trên nền phẳng, chạy tay không đạt 4,42 m/s. Mỗi nhóm đồ có một tốc độ tối đa. Bùn, băng chuyền, vật cản và thú cưng vẫn có thể ảnh hưởng đến chuyển động.

| Tình huống | So với chạy tay không | Tốc độ tối đa |
| --- | ---: | ---: |
| Tay không | 100% | 4,42 m/s |
| Bê thùng, ghế, vali và các món nhỏ khác | 80% | 3,54 m/s |
| Bê TV, máy giặt, bếp, tủ, bàn cà phê hoặc đồ cồng kềnh một người | 65% | 2,87 m/s |
| Hai người khiêng sofa, bàn lớn, bàn làm việc, ghế dài, tủ sách hoặc tủ thấp | 50% | 2,21 m/s |
| Hai người khiêng giường | 40% | 1,77 m/s |

Ở chế độ chơi đôi, cả hai đi cùng hướng để đạt tốc độ trong bảng. Nếu một người dừng nhưng vẫn nắm, người kia chỉ kéo được cả nhóm ở nửa tốc độ khiêng. Hai người kéo ngược nhau với lực bằng nhau thì món đồ đứng yên hoặc xoay theo vị trí của hai tay.

Nếu chỉ một người nắm đồ hai sao tím, người đó có thể kéo hay đẩy cho món đồ nhích tối đa **18 cm** tính từ vị trí nghỉ. Buông rồi nắm lại một mình không cộng thêm quãng đường. Đi vòng để xoay cho vừa cửa, sau đó nhờ bạn nắm đầu còn lại để cùng khiêng. Ở chế độ chơi đơn, các món cần hai người vẫn là vật cản cố định.

### Cách xếp xe

- **Chơi đơn** chỉ chuyển đồ nhẹ có sao xanh lá. Đồ nặng ở nguyên chỗ và có thể chắn lối. **Chơi đôi** chuyển toàn bộ danh sách. Mỗi người nắm một đầu có sao tím của món nặng để cùng khiêng.
- **Thả tại chỗ.** Buông Nắm khi muốn thả đồ. Vật rơi thẳng xuống dưới tay, giữ vị trí ngang và góc xoay lúc buông. Thả trước đuôi xe thì đồ rơi ra sân. Thả trên dốc thì đồ có thể trượt ngược xuống và bị chặn bởi chân người hoặc hàng khác.
- **Đặt trên sàn gỗ.** Đi theo mũi tên trên dốc cho đến khi toàn bộ đáy món đồ qua mép sàn. Khi thấy **Đặt nhẹ**, bấm lại **Nắm** hoặc nhả nút nếu đã chọn **Bấm giữ**. Với vật nặng, cả hai cùng bê lên sàn rồi một người ra lệnh đặt. Muốn xếp lại, đến gần và nắm món trên cùng.
- **Ném đồ nhẹ** bằng cách quay mặt về phía muốn ném rồi bấm **F**, **P** hoặc **Ném**. Vật bay ngay theo hướng đang nhìn, mũi tên lóe lên trong 0,42 giây. Tầm ném **4,92 m**. Nếu chọn **Bấm giữ**, giữ nút để chỉnh hướng rồi buông để ném.
- **Khi va chạm**, đồ nặng có thể đẩy lệch hoặc làm xoay đồ nhỏ. Vật có thể lộn vòng khi bay, đáp chéo và giữ góc đó trên xe. Đặt nhẹ khi muốn giữ góc đã căn.
- **Xoay đồ** theo góc tùy ý trong vòng 360°. Dừng xoay khi món đồ vừa thẳng với cửa. Nếu chọn **Bấm giữ**, chạm nhanh để chỉnh vài độ. Khi đi, đồ nhẹ quay dần theo hướng di chuyển.
- **Phối hợp khiêng đồ nặng.** Người nắm đầu tiên có thể đi vòng quanh đầu mình đang giữ để xoay món đồ tại chỗ. Cần đủ hai người để khiêng. Đi cùng hướng để di chuyển, khác hướng để xoay cùng nhau. Vị trí và hướng nhìn của cả hai quyết định hướng ném. Muốn ném chéo, hãy đổi góc đứng và nhìn mũi tên báo hướng.
- **Cùng lấy đà.** Khi cả hai đang nắm đồ, mỗi người dùng nút **Ném** của mình. Hai lần bắt đầu phải cách nhau tối đa **1,8 giây**. Với **Bấm một lần**, mỗi người bấm rồi nhấc tay. Với **Bấm giữ**, mỗi người giữ nút trong lúc lấy đà.
- **Một người chọn nhịp ném.** Đợi vạch vào vùng xanh và mũi tên sáng theo hướng muốn ném. Lúc này, **P1 hoặc P2** bấm **Ném** lần nữa nếu dùng **Bấm một lần**, hoặc thả nút nếu dùng **Bấm giữ**. Đồ bay ngay theo hướng mũi tên. Người kia không cần xác nhận. Nếu ném trước khi cả hai cùng lấy đà hoặc khi vạch ở giữa nhịp, đồ sẽ rơi tại chân.
- Đồ đặt xuống đất hoặc lên xe giữ góc vừa xoay. Hàng có thể va nhau và bật ngược ra qua đuôi xe mở. Thành bên giữ đồ xếp thấp, còn đồ trên cao có thể trượt qua thành. Chỉ những món đã nằm yên trong thùng xe mới được tính.
- Kéo đồ điện đến khi phích cắm bật ra. Có thể ném đồ nhỏ qua kính để mở đường tắt. Với cổng có bàn đạp, một người đứng giữ cho người kia đi qua. Khi chơi đơn, có thể đứng trên bàn đạp để ném hàng qua rồi đi vòng lấy.
- Bê bình gốm qua hết dốc rồi đặt nhẹ trên sàn gỗ. Ném sẽ làm vỡ ngay. Bình cũng vỡ sau ba lần va hoặc rơi, rồi xuất hiện lại ở gần điểm ban đầu. Những tờ giấy, đèn nhỏ hay đồ trang trí trên mặt bàn gắn cùng mô hình và không có nút riêng.
- Tìm sao trên đồ dùng nhà tắm và ngoài sân. Bồn cầu có thể tháo sẽ làm nước phun lên. Chó và mèo canh sân trong các nhà 02, 05 và 08. Nhà 03 và 07 cần giữ bàn đạp, còn nhà 06 sử dụng cửa tự động.
- Thanh xanh cho biết tỷ lệ hàng trên xe. Đồng hồ đếm ngược tới hạn giao, đổi màu khi còn 30 giây. Mở **Nhiệm vụ** để xem ba mốc thời gian.

### Cửa hẹp và vật cản

- **Đập cửa sổ** bằng nút Vả khi đứng sát kính và tay trống. Dùng F cho người 1 và P cho người 2 trên cùng bàn phím. Kính vỡ một lần, bệ cửa vẫn chắn người đi bộ.
- **Lao qua cửa sổ** bằng cách hướng vào phần giữa cửa và bấm Nhảy (Space hoặc I). Bạn có thể nhảy xuyên kính ngay lần đầu hoặc qua khung đã vỡ, theo cả hai chiều. Cần để tay trống và có chỗ đáp. Ném đồ nhỏ qua trước rồi nhảy theo.


- Một số cửa phòng trong nhà 02 đến 10 chỉ rộng 1,22 đến 1,58 m. Xoay món đồ trước khi vào cửa. Khi lối đi vướng, đứng cách cửa sổ vài bước, quay mặt về phía kính và ném một món vừa khung qua. Cú ném đầu làm vỡ kính. Bệ cửa vẫn chắn người đi bộ và giường. Với đồ dễ vỡ, hãy đi vòng và đặt nhẹ.
- **Dấu !** báo chó hoặc mèo sắp lao tới, hoặc thanh chắn đang chuyển động ở gần. Chó ở nhà 02 và 08, mèo ở nhà 05. Chúng có thể đuổi bạn khắp bên ngoài nhà, kể cả đường và dốc xe.
- Cún sủa hoặc mèo kêu trước khi đuổi theo. Hãy chạy vào nhà hoặc bấm nhảy lúc chúng đến gần. Nếu cún cắn gấu quần, tốc độ giảm 48% trong khoảng 1,6 giây. Mèo vồ làm chậm 37% trong khoảng 1,2 giây. Vòng cam ở chân biến mất khi bạn hồi tốc độ. Nếu một người về nhà, con vật chuyển sang đuổi người còn ở ngoài. Khi cả đội đã ở trong nhà, nó quay về chỗ cũ.

## Mười căn nhà

Mỗi nhà có ba lượt. Bảng ghi số món bắt buộc của từng lượt và thời gian để đạt từng huy chương **ở lượt 1**. Chơi đơn và chơi đôi có cùng chỉ tiêu. Khi chơi đơn, đồ nhẹ thay phần đồ phải khiêng hai người.

| Nhà | Lượt 1 | Lượt 2 | Lượt 3 | Vàng | Bạc | Đồng |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 · Chào buổi sáng | 15 | 20 | 25 | 3:45 | 4:30 | 5:00 |
| 02 · Sân phơi nắng | 25 | 30 | 35 | 3:56 | 4:44 | 5:15 |
| 03 · Gara của bác Tư | 25 | 30 | 35 | 4:08 | 4:57 | 5:30 |
| 04 · Quán cóc dọn bàn | 25 | 30 | 35 | 4:30 | 5:24 | 6:00 |
| 05 · Vườn sau cơn mưa | 25 | 30 | 35 | 4:41 | 5:38 | 6:15 |
| 06 · Đèn treo hai lối | 26 | 31 | 36 | 4:53 | 5:51 | 6:30 |
| 07 · Xưởng in cuối ngõ | 27 | 32 | 37 | 5:15 | 6:18 | 7:00 |
| 08 · Đường ray sơn đỏ | 28 | 33 | 38 | 5:38 | 6:45 | 7:30 |
| 09 · Kho hàng thất lạc | 29 | 34 | 39 | 6:00 | 7:12 | 8:00 |
| 10 · Đêm hội bên hồ | 30 | 35 | 40 | 6:23 | 7:39 | 8:30 |

### Qua màn và chơi lại

- **Đạt Đồng ngay lượt 1 là mở nhà kế tiếp.** Khi đủ hàng bắt buộc nằm vững trên xe, lượt chơi kết thúc ngay. Nếu hết giờ trước khi giao đủ, bạn có thể thử lại. Lượt thất bại không mở nhà mới và vẫn giữ kỷ lục đã có.
- Chơi lại ở lượt khó hơn là tùy chọn. Mỗi lượt mới thêm 5 món, hạn giao giảm khoảng 5% và khoang xe giữ nguyên kích thước. Xếp đồ lớn bên dưới và ném chồng đồ nhẹ lên trên. Có thể chơi lại bất cứ lượt nào đã mở.
- Ví dụ nhà 01 cần 15 món trong 5:00, 20 món trong 4:45 và 25 món trong 4:31. Mở bảng nhiệm vụ để xem các mốc của lượt hiện tại. **Cài đặt → Bật thêm giờ** tăng thời gian cho lượt sau. Lượt tập tự do không giới hạn thời gian và không lưu kết quả.
- Bản lưu đang chơi dở từ phiên bản có danh sách hàng khác sẽ bắt đầu lại ở cửa nhà. Kết quả đã lưu và các nhà đã mở vẫn giữ nguyên.

### Cách kiếm 5 sao

- Đồng, Bạc và Vàng tương ứng 1, 2 và 3 sao. Vàng yêu cầu giao đủ trong 75% thời gian và Bạc trong 90%, làm tròn đến giây. Mỗi nhà đóng góp tối đa 5 sao cho cả khu phố.
- Hai nhiệm vụ phụ cộng tối đa 2 sao. Đặt nhẹ cả ba bình hoa sao vàng lên xe để có thêm 1 sao. Hoàn thành thử thách riêng của căn nhà để thêm 1 sao nữa. Hãy làm trước khi giao món cuối.

## Dựng lại từ mã nguồn

Cài Node.js và npm, mở cửa sổ lệnh trong thư mục **`src/`** của gói nguồn đã giải nén. Lần cài thư viện cần kết nối mạng.

```sh
npm ci
node test-truck.mjs
node capacity.mjs
node tour.mjs
node build.mjs Overpacked.html
```

- `node test-spin.mjs` kiểm tra góc xoay, quán tính, độ ổn định khi xếp chồng và đồng bộ góc giữa hai máy.
- `node test-grip.mjs` kiểm tra nắm tay không, ôm đồng đội, kéo đồ chung và đồng bộ qua mạng. Sau khi chạy `npm run build`, dùng `node qa-control.mjs Overpacked.html` để thử ba tùy chọn bằng bàn phím và cảm ứng trong Chromium.
- `node test-truck.mjs` kiểm tra mô phỏng nhặt, chuyển và xếp đồ lên xe.
- `node yard-check.mjs` kiểm tra cảnh báo, nhảy né và giới hạn sân. `node neighborhoods.mjs --check-doors` kiểm tra đường đi và ném xuyên cửa kính. `node clearance.mjs` kiểm tra đường vận chuyển hình học cho 26 món nặng sau khi đã dọn đồ nhẹ.
- `node test-turn.mjs` kiểm tra giữ nguyên góc khi đặt, quay đồ theo hướng đi, phối hợp ném chéo và đồng bộ góc với người chơi thứ hai. `node test-diagonal-pile.mjs` kiểm tra va chạm với nhiều góc quay trong thùng xe.
- `node test-swing.mjs` thử cả hai hướng ném trên từng trục, từng cửa sổ thời gian, vật rơi, va chạm trên không và trạng thái truyền đến máy khách. `node test-piles.mjs` tạo nhiều lượt ném liên tiếp vào thùng xe trong sân thử.
- `node test-rounds.mjs` kiểm tra chỉ tiêu, thời gian, mở khóa và đồng bộ lượt. `node test-impact.mjs` và `node test-support.mjs` kiểm tra va chạm, đổ và xếp chồng.
- `node capacity.mjs` kiểm tra cơ chế va chạm khi xếp ở đuôi xe trên 20 cấu hình cơ sở cũ. Các khoang xe gọn trong chế độ nhiệm vụ dùng bài thử ném chồng riêng trong `test-rounds.mjs`.
- `node qa-link.mjs` mở hai hồ sơ Chromium để kiểm tra ghép phòng khi máy chủ LAN đang chạy trên máy này. Có thể chỉ định trình duyệt bằng biến CHROME_PATH.
- `node test-speed.mjs` đo tốc độ trên nền phẳng, tốc độ đi chéo và độ dịch chuyển tối đa của bảy món nặng khi chỉ nắm một đầu.
- `node test-pets.mjs` kiểm tra đường đuổi ngoài trời. `node test-history.mjs` kiểm tra dữ liệu lưu và khôi phục ở cả 10 nhà.
- `node test-replay.mjs` phát lại đúng chuỗi thao tác của hai người ở nhà 01, kiểm tra lượt ném, vị trí vali trên dốc, số món giao và trạng thái ở máy thứ hai.
- `node tour.mjs` chạy thử nhà 01 bằng thao tác mô phỏng và in chuỗi thao tác dạng JSON. Lệnh này không ghi đè tệp `tour.js` đã đóng gói.
- `node build.mjs Overpacked.html` dựng trang, tạo `assets/` và dùng các tệp nhà trong `levels/`. Có thể chỉ định đích khác, chẳng hạn `node build.mjs ../web/Overpacked.html`, để xuất cả trang, tài nguyên và dữ liệu nhà sang thư mục riêng.

### Các tệp thường chỉnh sửa

| Tệp | Nội dung |
| --- | --- |
| `levels/01.js` đến `levels/10.js` | Mỗi tệp chứa một căn nhà, bố trí phòng, tường, đồ vật, xe và thiết bị. |
| `index-levels.json` | Tên nhà, độ khó, mô tả và danh sách hàng hiển thị trước khi vào. Cập nhật cùng tệp nhà tương ứng khi thay đổi nhiệm vụ. |
| `studio-credit.mjs`, `studio-credit.css`, `152-studio.png` | Hoạt cảnh 152 Studio trước khi hiện logo Overpacked. |
| `journey.mjs`, `opening.mjs`, `ignition.mp3` | Menu, hoạt cảnh khởi động, hướng dẫn, điều khiển và tiến độ. |
| `atlas.mjs`, `district.mjs`, `facades.mjs` | Tải khu phố, lái xe và dựng mặt tiền từng nhà. |
| `interiors.mjs`, `town.mjs` | Màu tường, vật liệu sàn, tranh trang trí và nội thất. |
| `history.mjs` | Lưu và khôi phục lượt chơi đôi trên mỗi máy. |
| `lan.mjs`, `link.mjs`, `mirror.mjs` | Tạo phòng, ghép thiết bị và đồng bộ trò chơi. |
| `sim.mjs`, `footprint.mjs`, `bay.mjs`, `play.mjs` | Luật chơi, va chạm, xếp xe và hiển thị trong màn. |
| `town.mjs`, `fixtures.mjs`, `extra-decor.mjs` | Nhà, đường, xe tải, nội thất và sân vườn. |
| `rig.mjs`, `motion.mjs`, `pets.mjs` | Bộ xương, chuyển động nhân vật và thú cưng. |
| `score.mjs` | Nhạc nền và bộ phát âm thanh. |

## Video chơi mẫu

Video **Overpacked-Man-01.mp4** của bản 9 dài 54,5 giây, quay từ trò chơi ở 30 khung hình mỗi giây. Hai nhân vật thực hiện chuỗi lệnh mô phỏng điều khiển của hai người chơi. Để thử giống video, chọn **Bấm một lần** cho **Nắm** và **Bấm giữ** cho **Ném** và **Xoay**. Khi giằng co, phần trăm bên cạnh P1 và P2 biểu thị độ nghiêng cần điều khiển của từng người.

| Mốc video | Thao tác |
| --- | --- |
| 00:02–00:06 | P1 và P2 ôm nhau, lần lượt kéo bạn theo mình. |
| 00:13–00:18 | Hai người nắm cùng một ghế, kéo ngược hướng rồi đổi bên kéo mạnh hơn. |
| 00:22–00:24 | P1 thử kéo sofa một mình. Món đồ nhích 18 cm rồi dừng. |
| 00:25–00:31 | P2 nắm đầu còn lại. Hai người khiêng sofa đi được 2,21 m/s, bằng nửa tốc độ chạy tay không. |
| 00:35–00:38 | Cả hai lấy đà. P1 nhả F ở giây 37,2 trong khi P2 vẫn giữ P. Cả hai buông sofa cùng lúc. |
| 00:41–00:44 | P1 thả vali trên dốc và né sang bên. Vali trượt ngược ra sân khoảng 1,36 m. Xe vẫn chỉ có sofa. |
| 00:45–00:48 | P1 nhặt lại chiếc vali, đi lên sàn gỗ rồi đặt xuống. Khi vali nằm yên, bộ đếm tăng lên 2/7. |

Đây là lượt tập để thử các tương tác trên. Bạn có thể xem lại hoặc tự chơi từ đầu mà không ảnh hưởng tới tiến độ chiến dịch.

## Hình hiệu mở đầu

Logo 152 Studio sử dụng nguyên tệp PNG đã cung cấp. Dòng **Present** dùng Studio Credit Pixel, bản rút gọn của phông Press Start 2P do The Press Start 2P Project Authors phát triển. Gói nguồn lưu phông gốc, bản WOFF2 và giấy phép SIL Open Font License 1.1. Xem `LICENSES/StudioPixel-OFL.txt`.

## Ghi công âm nhạc

Nhạc menu và một bản nhạc chơi thay thế được viết riêng cho Overpacked trong `score.mjs`. Bản mặc định khi chuyển nhà là [**Monkeys Spinning Monkeys**](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011) của **Kevin MacLeod** ([incompetech.com](https://incompetech.com/)), phát hành theo [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Trò chơi phát lặp bản nhạc và điều chỉnh âm lượng khi chạy.

Bản nhạc được tìm thấy qua [101 Soundboards](https://www.101soundboards.com/sounds/567483-kevin-macleod-monkeys-spinning-monkeys). Bản chơi dùng AAC stereo 44,1 kHz chuyển từ bản thu đầy đủ. Gói nguồn giữ tệp MP3 gốc trong `src/monkeys.mp3`. Video màn đầu dùng một đoạn nhạc đã chỉnh âm lượng và phối với hiệu ứng của trò chơi.
