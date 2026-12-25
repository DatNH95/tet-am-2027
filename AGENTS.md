# Tết Đinh Mùi 2027 · Quy ước dự án

## Giao diện và DOM

- HTML/CSS/JS thuần, tĩnh là mã nguồn chạy trực tiếp và cơ sở bàn giao DEV. Không thêm React, Next.js, Tailwind hoặc framework/runtime tương đương. Khi thay thứ tự các box, giữ ID chuyên mục và link menu.
- Theo hợp đồng DOM tham khảo từ Travel Awards 2026: `body.home > header.home-header`, menu, `div.wrap-homepage.width_common > section`, `footer.home-footer`. Header/footer là con trực tiếp của body. Hàng nhận diện VnExpress/Thời sự và hàng tên chuyên trang cùng menu tham khảo Hà Nội Today. Giữ skip link, landmark, ID, nhãn và điều hướng bàn phím.
- Khung Tết rộng tối đa 1.100 px theo yêu cầu chuyên trang. Quảng cáo chữ U là lớp nền bên ngoài nội dung, dùng hook `--tet-u-background` khi có cấu hình quảng cáo từ hệ thống VnExpress.
- Dùng [VnExpress Design System](https://vnexpress-design-system.vne-designops.workers.dev/llms.txt) cho trang chủ và trang design system. Bản local nhúng font, token và JS thuần dựng component VDS theo hướng dẫn prototype. Tiêu đề bài dùng Merriweather, lead và toàn bộ chữ menu dùng Arial theo yêu cầu dự án. Icon Home sử dụng SVG người dùng cung cấp. Khi chuyển sang production hoặc bàn giao HTML/CSS, dùng release VDS và dựng HTML component trước để không phụ thuộc vào runtime.
- Bài, ảnh và dữ liệu tiện ích trên bản preview dùng để duyệt layout. Chỉ đưa dữ liệu sản xuất hoặc kết nối dịch vụ khi có nguồn đã duyệt. Khi bổ sung nghiệp vụ gửi nội dung, chỉ báo gửi thành công sau xác nhận từ hệ thống.
- Podcast, Longform và Interactive dùng DOM nhận diện định dạng của VnExpress ở bản tích hợp; bản preview chỉ hiển thị ảnh và tiêu đề cho các bài này.
- Khung ảnh bài viết trên desktop và mobile theo tỷ lệ 5:3; giữ `object-fit: cover`. Box Multimedia dùng nền Tết nhẹ, tiêu đề chữ Merriweather và cụm vector bao quanh chữ gọn 46 px, không che chữ. Tin trong box có bóng đổ khi hover.
- Chạy `node serve.mjs` để xem local. Kiểm tra desktop/mobile, các anchor và tương tác bị ảnh hưởng trước khi chia sẻ.

## Đẩy GitHub và đồng bộ Vercel

- Dùng repository `DatNH95/tet-am-2027`. Khi có yêu cầu đẩy GitHub, kiểm tra remote, branch và thay đổi hiện có. Fetch, kiểm tra chênh lệch, stage file đúng phạm vi, kiểm tra rồi push. Giữ các sửa đổi ngoài phạm vi và không force push.
- Theo lệnh “đẩy lên GitHub” của dự án, đồng bộ bản tương ứng trên Vercel. Xác minh liên kết repo, production branch và project Vercel dành cho Tết trước khi chạy hoặc chờ deploy. Xác minh commit được deploy, trạng thái READY và URL sau deploy.
- Báo hash commit và URL Vercel. Thêm link diff hoặc đóng gói bàn giao riêng khi được yêu cầu. Giữ ảnh QA và log ngoài commit.
