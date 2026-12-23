# TWENTY-ONE

## Cập nhật GitHub

Giải nén ZIP và tải các file bên trong lên gốc repository, cùng cấp index.html, server.cjs và package.json. Ghi đè các file trùng tên. Render chạy từ gốc repository với npm install và npm start. Giữ DATABASE_URL và ALLOWED_ORIGINS. EdgeOne xuất bản thư mục gốc chứa index.html. Chờ cả hai triển khai xong.

## Dụng cụ xét xử

Khi tạo phòng, chủ phòng chọn Máy phóng điện hoặc Ngài Đầu Cưa. Lựa chọn được máy chủ đồng bộ cho mọi người. Với bot, chọn trong Setting. Dụng cụ chỉ thay đổi hiệu ứng trình bày, luật tính điểm giữ nguyên.

Ngài Đầu Cưa dùng biểu tượng cách điệu ở giữa bàn, chỉ hướng phía người thua. Khi mất HP hiện Nhắc nhở nhỏ nhẹ, khi kết thúc hiện Kết liễu. Âm thanh lấy từ mẫu đã cung cấp. Hãy kiểm tra quyền phân phối âm thanh trước khi công khai.

## Giao diện và chuyển cảnh

- Máy phát bài ở giữa phía bên phải.
- Các lựa chọn đồ họa, FPS, ngôn ngữ và số người dùng giao diện riêng.
- Nút SETTING và con trỏ Át trong Setting.
- Bàn được dựng khi cửa đóng, trò chơi tiếp tục khi cửa mở xong.
- Khi đối thủ rời trận, hiệu ứng kết thúc xuất hiện trước màn kết quả. Máy chủ ghi nhận kết quả ngay để giữ đồng bộ.

## Kiểm tra

Chạy npm ci rồi npm test. Có kiểm thử lựa chọn dụng cụ, thời gian mở cửa và thông báo rời trận.

## Hiệu ứng cinematic

Ngài Đầu Cưa có thêm màn đỏ và hạt sáng khi xuất hiện hiệu ứng xét xử. Chế độ hiệu năng giảm số hạt. Thiết bị có tùy chọn giảm chuyển động sẽ không hiển thị hạt chuyển động.

## Sửa nghe thử và đấu bot

Nút nghe thử phát âm thanh của dụng cụ đang chọn. Ngài Đầu Cưa dùng đoạn âm thanh ngắn từ tệp bubba đã cung cấp. Phần đấu bot có lựa chọn dụng cụ riêng trên giao diện, đồng bộ với Setting và được lưu trên trình duyệt.
