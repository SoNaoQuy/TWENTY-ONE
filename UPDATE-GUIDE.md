# TWENTY-ONE — Cập nhật giao diện và đấu bot

- Bài công khai đứng trước các dấu hỏi, ví dụ 6 + ? + ?.
- Bot có hai chế độ luật và năm mức khó, chọn bằng thẻ.
- Chế độ Chỉ còn một, đoán xem? giữ các lá rút sau úp với cả hai.
- Trên điện thoại, chạm bắt đầu để xin toàn màn hình và xoay ngang trước intro. Nếu trình duyệt không hỗ trợ khóa hướng, hãy xoay máy thủ công hoặc tiếp tục ở chế độ dọc.
- Nút Tạm dừng nằm bên trái. Với bot, ván tạm dừng. Trong multiplayer, đồng hồ và trận vẫn chạy khi mở menu.
- Giao diện tạo phòng được chỉnh căn lề.

## Đưa lên GitHub
Giải nén và tải các file bên trong lên gốc repository chung của Head và Brain, cùng cấp index.html và package.json. Không tải thư mục bao ngoài. Giữ DATABASE_URL và ALLOWED_ORIGINS trên Render. EdgeOne xuất bản thư mục gốc chứa index.html. Chờ cả hai dịch vụ triển khai xong.

## Kiểm tra
npm ci
npm test

Kiểm thử dùng dữ liệu tạm cục bộ. Việc khóa hướng và toàn màn hình phụ thuộc trình duyệt và thiết bị.

## Âm thanh kết thúc
Khi kết thúc toàn bộ trận, trò chơi dừng các âm thanh đang phát và đã lên lịch, tắt tiếng thở lặp, rồi phát một lần file universfield-male-death-scream-123078.mp3 đã nhúng trong index.html. Có nút nghe thử trong Cài đặt. Trận mới bật lại âm thanh thông thường.

## Âm thanh bài
- File oxidvideos-placing-poker-chips-522521.mp3 được nhúng cho phát, rút, đặt, chọn và di chuyển bài số/Sono.
- File freesound_community-shuffle-cards-46455.mp3 được nhúng cho thao tác xoay.
- Chuyển sang lá khác bắt đầu lại hoạt ảnh và âm xoay cho lá mới. Multiplayer đồng bộ tư thế xoay Sono bằng thông tin ẩn.
- Cập nhật cả Head và Brain từ gói này. Render cần bản server.cjs mới để đồng bộ xoay Sono.
