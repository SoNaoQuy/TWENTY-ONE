# TWENTY-ONE — cập nhật luật Sono

## Nội dung
- Màn ẤN VÀO ĐỂ BẮT ĐẦU xuất hiện trên máy tính và điện thoại. Sau khi nhấn, trang xin toàn màn hình rồi phát intro. Điện thoại thử khóa ngang nếu trình duyệt hỗ trợ. Nếu không, hãy xoay máy thủ công.
- Phòng và chế độ bot có lựa chọn Không còn bí mật. Bài chính và Sono của hai bên đều hiện. Phòng xếp hạng tiếp tục dùng luật Cổ điển.
- Khiên chặn toàn bộ đòn điện khi xét bài. Khiên đôi chặn 2 sát thương. Cướp Khiên lấy toàn bộ Khiên của đối thủ.
- Hạ cược có thể đưa cược về 0. Cược tăng/giảm trở về mặc định ở ván tiếp theo.
- Sát thương gây 1 HP trực tiếp lên đối thủ, tốn 1 Khiên của người dùng hoặc 1 HP khi không có Khiên. Có hoạt ảnh phóng bài và hiệu ứng máu.
- Mất lượt khiến đối thủ bỏ lượt kế tiếp. Giành lại tự kích hoạt khi bị hủy bài, đổi bài hoặc cướp Khiên và chặn hiệu ứng đó. Ngắt điện miễn sát thương điện khi xét bài trong ván hiện tại.
- Nếu phí tự mất HP khiến người dùng và đối thủ cùng hết HP, người dùng thẻ Sát thương thua.

## Cập nhật GitHub
Giải nén và tải các file bên trong thư mục này lên gốc repository chung, cùng cấp index.html, server.cjs và package.json. Ghi đè các file tương ứng. Giữ DATABASE_URL và ALLOWED_ORIGINS trên Render. Head trên EdgeOne xuất bản thư mục chứa index.html. Chờ Render và EdgeOne triển khai xong.

## Kiểm tra
Chạy npm ci rồi npm test. Các bài kiểm thử dùng dữ liệu tạm cục bộ.
