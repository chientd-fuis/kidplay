// Câu đố for the riddle game. Folk-style riddles (short 4-word lines, or lục bát), one answer each,
// always a character from the pack so the four answers can be pictures.
// d: 1 = short and obvious (sound, colour), 2 = needs a bit more thinking.
export interface Riddle { q: string[]; a: string; name: string; d: 1 | 2 }

export const RIDDLES: Riddle[] = [
  // con vật
  { a: 'animals/pig', name: 'con lợn', d: 1, q: ['Con gì ăn no', 'Bụng to mắt híp', 'Mồm kêu ụt ịt', 'Nằm thở phì phò?'] },
  { a: 'animals/bunny', name: 'con thỏ', d: 1, q: ['Con gì tai dài', 'Mắt hồng lông mượt', 'Thích ăn cà rốt', 'Nhảy nhót tung tăng?'] },
  { a: 'animals/cat', name: 'con mèo', d: 1, q: ['Con gì có ria', 'Rửa mặt bằng chân', 'Meo meo nó gọi', 'Bắt chuột rất tài?'] },
  { a: 'animals/cat', name: 'con mèo', d: 2, q: ['Con gì mắt sáng trong đêm', 'Rón ra rón rén đi êm bắt chuột?'] },
  { a: 'animals/dog', name: 'con chó', d: 1, q: ['Con gì thức suốt đêm thâu', 'Thấy người lạ đến gâu gâu sủa liền?'] },
  { a: 'animals/chick', name: 'con gà con', d: 1, q: ['Con gì lông vàng', 'Chiếp chiếp suốt ngày', 'Theo mẹ đi tìm', 'Từng hạt thóc rơi?'] },
  { a: 'animals/frog', name: 'con ếch', d: 1, q: ['Con gì nhảy nhót bờ ao', 'Trời mưa ộp ộp gọi nhau rộn ràng?'] },
  { a: 'animals/bear', name: 'con gấu', d: 2, q: ['Con gì to lớn lông dày', 'Thích ăn mật ngọt, ngủ say mùa đông?'] },
  { a: 'animals/panda', name: 'con gấu trúc', d: 2, q: ['Con gì lông trắng lông đen', 'Mắt như đeo kính, thích ăn lá tre?'] },
  { a: 'animals/fox', name: 'con cáo', d: 2, q: ['Con gì tai nhọn đuôi bông', 'Lông màu cam đỏ, tinh khôn trong rừng?'] },
  { a: 'animals/lion', name: 'con sư tử', d: 1, q: ['Con gì bờm rậm oai phong', 'Gầm vang khắp chốn, là vua rừng xanh?'] },
  // trái cây
  { a: 'fruits/pineapple', name: 'quả dứa', d: 2, q: ['Quả gì mắt mọc quanh mình', 'Đầu đội vương miện xanh xanh, thơm lừng?'] },
  { a: 'fruits/watermelon', name: 'quả dưa hấu', d: 1, q: ['Quả gì vỏ xanh', 'Ruột đỏ như son', 'Hạt đen nho nhỏ', 'Ngọt mát ngày hè?'] },
  { a: 'fruits/banana', name: 'quả chuối', d: 1, q: ['Quả gì cong cong', 'Vỏ vàng dễ bóc', 'Bạn khỉ thích lắm', 'Ngọt thơm mềm mềm?'] },
  { a: 'fruits/durian', name: 'quả sầu riêng', d: 2, q: ['Quả gì gai góc đầy mình', 'Mùi thơm nồng nàn, cơm vàng béo ngon?'] },
  { a: 'fruits/grape', name: 'quả nho', d: 1, q: ['Quả gì từng chùm', 'Tròn tròn tím tím', 'Leo giàn đung đưa', 'Vừa chua vừa ngọt?'] },
  { a: 'fruits/orange', name: 'quả cam', d: 2, q: ['Quả gì tròn trịa', 'Vỏ màu như tên', 'Bóc ra từng múi', 'Mọng nước ngọt thơm?'] },
  { a: 'fruits/lemon', name: 'quả chanh', d: 1, q: ['Quả gì nho nhỏ', 'Chua ơi là chua', 'Pha nước mùa hè', 'Thêm đường mát lạnh?'] },
  { a: 'fruits/strawberry', name: 'quả dâu tây', d: 2, q: ['Quả gì đỏ thắm', 'Hình như trái tim', 'Hạt nhỏ li ti', 'Mọc ngay ngoài vỏ?'] },
  { a: 'fruits/apple', name: 'quả táo', d: 1, q: ['Quả gì tròn tròn', 'Đỏ hồng bóng loáng', 'Cắn vào giòn tan', 'Nàng Bạch Tuyết ăn?'] },
  { a: 'fruits/pear', name: 'quả lê', d: 2, q: ['Quả gì da vàng', 'Đầu nhỏ đít to', 'Cắn vào mát giòn', 'Nhiều nước ngọt lịm?'] },
  // đồ vật
  { a: 'objects/umbrella', name: 'cái ô', d: 1, q: ['Cái gì mưa nắng xòe ra', 'Che em khỏi ướt, về nhà cụp vào?'] },
  { a: 'objects/clock', name: 'cái đồng hồ', d: 2, q: ['Cái gì có mặt không mồm', 'Ba kim cùng chạy, sớm hôm tích tắc?'] },
  { a: 'objects/pencil', name: 'cái bút chì', d: 2, q: ['Mình bằng thân gỗ', 'Ruột đen bên trong', 'Càng viết càng ngắn', 'Là cái gì đây?'] },
  { a: 'objects/book', name: 'quyển sách', d: 2, q: ['Không phải là cây', 'Mà có nhiều lá', 'Lá đầy chữ, hình', 'Mở ra bé đọc?'] },
  { a: 'objects/ball', name: 'quả bóng', d: 1, q: ['Cái gì tròn tròn', 'Đá thì lăn đi', 'Ném thì nảy lên', 'Bé chơi vui ghê?'] },
  { a: 'objects/backpack', name: 'cái cặp', d: 1, q: ['Cái gì bé đeo trên lưng', 'Đựng sách đựng vở, cùng em đến trường?'] },
  { a: 'objects/milk', name: 'hộp sữa', d: 1, q: ['Cái gì hộp nhỏ', 'Có ống hút xinh', 'Uống vào bé lớn', 'Trắng thơm béo ngậy?'] },
  { a: 'objects/mug', name: 'cái cốc', d: 2, q: ['Cái gì có quai', 'Bé cầm uống nước', 'Uống sữa uống trà', 'Xong thì rửa sạch?'] },
];

export const RIDDLE_CHARS = [...new Set(RIDDLES.map((r) => r.a))];
