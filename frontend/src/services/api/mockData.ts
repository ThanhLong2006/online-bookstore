import type { Book, Category, PageResult } from '../../types/book'

export const mockCategories: Category[] = [
  { id: 'fiction', name: 'Tiểu thuyết', slug: 'tieu-thuyet' },
  { id: 'business', name: 'Kinh doanh', slug: 'kinh-doanh' },
  { id: 'self-help', name: 'Kỹ năng', slug: 'ky-nang' },
  { id: 'tech', name: 'Công nghệ', slug: 'cong-nghe' },
  { id: 'kids', name: 'Thiếu nhi', slug: 'thieu-nhi' },
  { id: 'foreign', name: 'Ngoại văn', slug: 'ngoai-van' },
  { id: 'comics', name: 'Manga / Comic', slug: 'manga-comic' },
  { id: 'education', name: 'Giáo khoa', slug: 'giao-khoa' },
]

const now = Date.now()

export const mockBooks: Book[] = [
  {
    id: 1,
    title: 'Atomic Habits',
    author: 'James Clear',
    publisher: 'Avery',
    year: 2018,
    pages: 320,
    price: 189000,
    originalPrice: 239000,
    discountPercent: 20,
    rating: 4.8,
    ratingCount: 12840,
    sold: 32450,
    views: 210345,
    isNew: true,
    coverUrl:
      'https://covers.openlibrary.org/b/id/8225266-L.jpg',
    category: mockCategories.find((c) => c.id === 'self-help'),
    stock: 12,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 2).toISOString(),
    description:
      'Atomic Habits mang đến một hệ thống xây dựng thói quen dựa trên những thay đổi nhỏ nhưng nhất quán. Thay vì cố gắng “lột xác” chỉ sau một đêm, cuốn sách hướng bạn tập trung vào quy trình: tối ưu môi trường, thiết kế tín hiệu kích hoạt, và củng cố phần thưởng để hành vi tốt trở nên tự nhiên. Tác giả giải thích rõ cơ chế hình thành thói quen, vì sao ý chí thường thất bại, và cách biến mục tiêu lớn thành hành động nhỏ lặp lại. Qua các câu chuyện thực tế và ví dụ dễ áp dụng, bạn sẽ học cách bắt đầu từ việc “trở thành người như thế nào”, rồi mới đến “làm điều gì”. Đây là lựa chọn phù hợp cho người muốn cải thiện hiệu suất làm việc, sức khoẻ, học tập và kỷ luật cá nhân một cách bền vững.',
  },
  {
    id: 2,
    title: 'Clean Code',
    author: 'Robert C. Martin',
    publisher: 'Prentice Hall',
    year: 2008,
    pages: 464,
    price: 299000,
    originalPrice: 359000,
    discountPercent: 17,
    rating: 4.7,
    ratingCount: 8421,
    sold: 15420,
    views: 180120,
    coverUrl:
      'https://covers.openlibrary.org/b/id/9641996-L.jpg',
    category: mockCategories.find((c) => c.id === 'tech'),
    stock: 8,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 6).toISOString(),
    description:
      'Clean Code là “kim chỉ nam” cho lập trình viên muốn viết phần mềm dễ đọc và dễ bảo trì. Cuốn sách không chỉ nói về phong cách, mà đi sâu vào tư duy thiết kế: đặt tên rõ nghĩa, hàm ngắn gọn, tách trách nhiệm, xử lý lỗi đúng cách và giảm phụ thuộc. Thông qua ví dụ refactor chi tiết, bạn sẽ thấy sự khác biệt giữa code “chạy được” và code “đáng tin cậy”. Những nguyên tắc trong Clean Code giúp đội nhóm giảm chi phí bảo trì, tăng tốc phát triển tính năng và hạn chế bug phát sinh. Nếu bạn đang xây dựng sản phẩm dài hạn hoặc làm việc trong team, đây là tài liệu nên đọc để nâng chuẩn chất lượng code và kỷ luật kỹ thuật.',
  },
  {
    id: 3,
    title: 'Dune',
    author: 'Frank Herbert',
    publisher: 'Chilton Books',
    year: 1965,
    pages: 688,
    price: 219000,
    originalPrice: 219000,
    rating: 4.6,
    ratingCount: 22015,
    sold: 9830,
    views: 99010,
    coverUrl:
      'https://covers.openlibrary.org/b/id/8101343-L.jpg',
    category: mockCategories.find((c) => c.id === 'fiction'),
    stock: 6,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 9).toISOString(),
    description:
      'Dune là tác phẩm khoa học viễn tưởng kinh điển kết hợp chính trị, tôn giáo và sinh thái học trong một thế giới rộng lớn. Bối cảnh xoay quanh hành tinh sa mạc Arrakis – nơi duy nhất sản sinh “spice”, tài nguyên quý giá điều khiển quyền lực của cả đế chế. Câu chuyện theo chân Paul Atreides khi gia tộc bị cuốn vào âm mưu tranh giành, buộc anh phải thích nghi, trưởng thành và đối mặt với định mệnh. Dune hấp dẫn bởi hệ thống thế giới sâu sắc, nhân vật có chiều sâu và những câu hỏi về quyền lực, niềm tin và hậu quả của lựa chọn. Đây là cuốn sách phù hợp cho người yêu thích sử thi, chiến lược và những câu chuyện có tầm vóc triết học.',
  },
  {
    id: 4,
    title: 'The Lean Startup',
    author: 'Eric Ries',
    publisher: 'Crown Business',
    year: 2011,
    pages: 336,
    price: 199000,
    originalPrice: 249000,
    discountPercent: 20,
    rating: 4.5,
    ratingCount: 5120,
    sold: 12110,
    views: 77500,
    coverUrl:
      'https://covers.openlibrary.org/b/id/6979861-L.jpg',
    category: mockCategories.find((c) => c.id === 'business'),
    stock: 15,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 12).toISOString(),
    description:
      'The Lean Startup giới thiệu cách xây dựng sản phẩm trong điều kiện không chắc chắn bằng vòng lặp Build–Measure–Learn. Thay vì làm một kế hoạch dài rồi hy vọng thành công, bạn tạo MVP, đo lường hành vi người dùng, học nhanh và điều chỉnh liên tục. Cuốn sách giúp bạn phân biệt “tăng trưởng thật” với những chỉ số ảo, đồng thời đưa ra các chiến thuật kiểm thử giả thuyết, cải tiến sản phẩm và tối ưu mô hình kinh doanh. Đây là lựa chọn phù hợp cho founder, product manager, marketer và bất kỳ ai tham gia xây dựng sản phẩm số. Lean không chỉ là tốc độ, mà là học đúng thứ cần học để tránh lãng phí thời gian và nguồn lực.',
  },
  {
    id: 5,
    title: 'Harry Potter (Bản minh hoạ)',
    author: 'J.K. Rowling',
    publisher: 'Bloomsbury',
    year: 1997,
    pages: 256,
    price: 259000,
    originalPrice: 309000,
    discountPercent: 16,
    rating: 4.9,
    ratingCount: 40210,
    sold: 60210,
    views: 450000,
    isNew: true,
    coverUrl:
      'https://covers.openlibrary.org/b/id/10521270-L.jpg',
    category: mockCategories.find((c) => c.id === 'kids'),
    stock: 20,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 1).toISOString(),
    description:
      'Harry Potter phiên bản minh hoạ mang lại trải nghiệm đọc giàu hình ảnh, phù hợp cho cả thiếu nhi và người sưu tầm. Thế giới phù thuỷ được tái hiện bằng nét vẽ chi tiết, giúp câu chuyện trở nên sống động hơn qua từng trang. Đây là hành trình về tình bạn, lòng dũng cảm và sự trưởng thành khi Harry bước vào Hogwarts, khám phá thân phận và đối mặt với những bí ẩn. Bản minh hoạ đặc biệt phù hợp để đọc cùng gia đình, làm quà tặng, hoặc bổ sung vào tủ sách như một ấn bản đẹp. Nếu bạn yêu thích không khí kỳ ảo, nhẹ nhàng nhưng cuốn hút, đây là lựa chọn rất đáng cân nhắc.',
  },
  {
    id: 6,
    title: 'Deep Work',
    author: 'Cal Newport',
    publisher: 'Grand Central Publishing',
    year: 2016,
    pages: 304,
    price: 179000,
    originalPrice: 229000,
    discountPercent: 22,
    rating: 4.6,
    ratingCount: 10980,
    sold: 24560,
    views: 210500,
    coverUrl:
      'https://covers.openlibrary.org/b/id/10523394-L.jpg',
    category: mockCategories.find((c) => c.id === 'self-help'),
    stock: 10,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 4).toISOString(),
    description:
      'Deep Work khẳng định tập trung sâu là một kỹ năng hiếm nhưng cực kỳ giá trị trong thời đại xao nhãng. Cuốn sách hướng dẫn cách tạo môi trường làm việc giúp bạn đi vào trạng thái tập trung, hạn chế phân tán từ mạng xã hội, email và cuộc họp dày đặc. Tác giả đưa ra các nguyên tắc thực hành: lên lịch làm việc sâu, thiết kế thói quen, đo lường kết quả và “tập luyện” khả năng tập trung như một cơ bắp. Bên cạnh đó là các câu chuyện từ những người tạo ra thành tựu lớn nhờ kỷ luật tập trung. Nếu bạn muốn nâng hiệu suất, học nhanh hơn và làm ra sản phẩm chất lượng, Deep Work là một lựa chọn rất thực tế.',
  },
  {
    id: 7,
    title: 'Nhà giả kim',
    author: 'Paulo Coelho',
    publisher: 'HarperOne',
    year: 1993,
    pages: 208,
    price: 99000,
    originalPrice: 129000,
    discountPercent: 23,
    rating: 4.4,
    ratingCount: 18020,
    sold: 33210,
    views: 275400,
    coverUrl:
      'https://covers.openlibrary.org/b/id/10518529-L.jpg',
    category: mockCategories.find((c) => c.id === 'fiction'),
    stock: 25,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 15).toISOString(),
    description:
      'Nhà giả kim là câu chuyện ngắn gọn nhưng giàu biểu tượng về hành trình đi tìm “kho báu” và khám phá bản thân. Nhân vật chính rời bỏ vùng đất quen thuộc, băng qua sa mạc, gặp gỡ nhiều con người và trải nghiệm để hiểu điều mình thật sự theo đuổi. Cuốn sách truyền cảm hứng bằng giọng văn giản dị, khuyến khích bạn lắng nghe trái tim, dũng cảm lựa chọn và tin vào “dấu hiệu” trên đường đi. Không phải ai cũng đọc Nhà giả kim theo cùng một cách: có người thấy đó là câu chuyện về ước mơ, có người coi là triết lý sống. Dù thế nào, đây vẫn là lựa chọn dễ đọc, giàu động lực và phù hợp để tặng.',
  },
  {
    id: 8,
    title: 'Eloquent JavaScript',
    author: 'Marijn Haverbeke',
    publisher: 'No Starch Press',
    year: 2018,
    pages: 472,
    price: 269000,
    originalPrice: 319000,
    discountPercent: 16,
    rating: 4.5,
    ratingCount: 6230,
    sold: 8920,
    views: 94000,
    coverUrl:
      'https://covers.openlibrary.org/b/id/10523325-L.jpg',
    category: mockCategories.find((c) => c.id === 'tech'),
    stock: 7,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 7).toISOString(),
    description:
      'Eloquent JavaScript dẫn dắt bạn từ nền tảng ngôn ngữ tới cách tư duy lập trình hiện đại, kèm bài tập thực hành để “cầm tay chỉ việc”. Cuốn sách không chỉ dạy cú pháp mà còn giúp bạn hiểu rõ cấu trúc dữ liệu, hàm bậc cao, xử lý bất đồng bộ, DOM và cách xây dựng chương trình có tổ chức. Các chương cuối cung cấp dự án nhỏ giúp bạn áp dụng kiến thức vào thực tế. Đây là lựa chọn phù hợp cho người học JavaScript nghiêm túc, muốn xây nền tảng vững chắc để làm web frontend/backend. Nếu bạn thích học theo kiểu hiểu bản chất và luyện tập, Eloquent JavaScript là cuốn rất đáng đọc.',
  },
  {
    id: 9,
    title: 'Start With Why',
    author: 'Simon Sinek',
    publisher: 'Portfolio',
    year: 2009,
    pages: 256,
    price: 159000,
    originalPrice: 199000,
    discountPercent: 20,
    rating: 4.3,
    ratingCount: 4100,
    sold: 7350,
    views: 52000,
    coverUrl:
      'https://covers.openlibrary.org/b/id/10522251-L.jpg',
    category: mockCategories.find((c) => c.id === 'business'),
    stock: 9,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 10).toISOString(),
    description:
      'Start With Why tập trung vào câu hỏi đơn giản nhưng mạnh mẽ: “Vì sao bạn làm điều đó?”. Tác giả cho rằng những cá nhân và tổ chức truyền cảm hứng luôn bắt đầu từ WHY, sau đó mới đến HOW và WHAT. Cuốn sách trình bày mô hình Golden Circle, kèm ví dụ từ Apple, Martin Luther King Jr. và nhiều thương hiệu khác. Nội dung phù hợp cho người làm quản lý, marketing, xây dựng thương hiệu hoặc bất kỳ ai muốn làm rõ động lực cốt lõi để tạo ra ảnh hưởng. Khi bạn hiểu WHY, việc ra quyết định, định vị và dẫn dắt đội nhóm trở nên nhất quán hơn. Đây là cuốn dễ đọc và rất hữu ích để “đặt lại nền” cho chiến lược.',
  },
  {
    id: 10,
    title: 'The Very Hungry Caterpillar',
    author: 'Eric Carle',
    publisher: 'World Publishing Company',
    year: 1969,
    pages: 32,
    price: 79000,
    originalPrice: 99000,
    discountPercent: 20,
    rating: 4.7,
    ratingCount: 9050,
    sold: 28000,
    views: 130000,
    coverUrl:
      'https://covers.openlibrary.org/b/id/8774576-L.jpg',
    category: mockCategories.find((c) => c.id === 'kids'),
    stock: 30,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 3).toISOString(),
    description:
      'The Very Hungry Caterpillar là một trong những cuốn sách tranh thiếu nhi nổi tiếng nhất thế giới. Hành trình của chú sâu nhỏ từ lúc nở ra cho đến khi hoá bướm được kể bằng ngôn ngữ đơn giản, hình minh hoạ rực rỡ và nhịp điệu dễ nhớ. Cuốn sách giúp trẻ làm quen với các khái niệm cơ bản như ngày trong tuần, đếm số, và thói quen ăn uống, đồng thời khơi gợi tình yêu đọc sách từ rất sớm. Đây là lựa chọn tuyệt vời để bố mẹ đọc cùng con, tạo thời gian gắn kết và hình thành thói quen đọc mỗi ngày.',
  },
  {
    id: 11,
    title: 'Sapiens - Lược sử loài người',
    author: 'Yuval Noah Harari',
    publisher: 'NXB Thế Giới',
    year: 2014,
    pages: 560,
    price: 169000,
    originalPrice: 199000,
    discountPercent: 15,
    rating: 4.8,
    ratingCount: 15000,
    sold: 22000,
    views: 190000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8228690-L.jpg',
    category: mockCategories.find((c) => c.id === 'foreign'),
    stock: 15,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 16).toISOString(),
    description: 'Sapiens đưa độc giả vào một hành trình kinh ngạc qua toàn bộ lịch sử loài người, từ những vượn nhân hình đầu tiên cho đến kỷ nguyên hiện đại.',
  },
  {
    id: 12,
    title: 'Tư duy Nhanh và Chậm',
    author: 'Daniel Kahneman',
    publisher: 'NXB Thế Giới',
    year: 2011,
    pages: 612,
    price: 219000,
    originalPrice: 279000,
    discountPercent: 21,
    rating: 4.6,
    ratingCount: 8000,
    sold: 12000,
    views: 110000,
    coverUrl: 'https://covers.openlibrary.org/b/id/10148418-L.jpg',
    category: mockCategories.find((c) => c.id === 'self-help'),
    stock: 10,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 17).toISOString(),
  },
  {
    id: 13,
    title: 'Từ Không đến Một',
    author: 'Peter Thiel',
    publisher: 'NXB Trẻ',
    year: 2014,
    pages: 280,
    price: 125000,
    originalPrice: 155000,
    discountPercent: 19,
    rating: 4.5,
    ratingCount: 4200,
    sold: 8500,
    views: 65000,
    coverUrl: 'https://covers.openlibrary.org/b/id/9254859-L.jpg',
    category: mockCategories.find((c) => c.id === 'business'),
    stock: 20,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 18).toISOString(),
  },
  {
    id: 14,
    title: 'Máu Bẩn (Bad Blood)',
    author: 'John Carreyrou',
    publisher: 'NXB Trẻ',
    year: 2018,
    pages: 420,
    price: 159000,
    originalPrice: 199000,
    discountPercent: 20,
    rating: 4.7,
    ratingCount: 5100,
    sold: 9400,
    views: 82000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8364372-L.jpg',
    category: mockCategories.find((c) => c.id === 'business'),
    stock: 12,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 19).toISOString(),
  },
  {
    id: 15,
    title: 'Thiết kế hệ thống chuyên sâu',
    author: 'Martin Kleppmann',
    publisher: 'O’Reilly Media',
    year: 2017,
    pages: 612,
    price: 389000,
    originalPrice: 450000,
    discountPercent: 13,
    rating: 4.9,
    ratingCount: 3100,
    sold: 4500,
    views: 60000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8282918-L.jpg',
    category: mockCategories.find((c) => c.id === 'tech'),
    stock: 8,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 20).toISOString(),
  },
  {
    id: 16,
    title: 'Lập trình viên thực tế',
    author: 'Andrew Hunt',
    publisher: 'Addison-Wesley',
    year: 1999,
    pages: 352,
    price: 289000,
    originalPrice: 350000,
    discountPercent: 17,
    rating: 4.8,
    ratingCount: 4200,
    sold: 6800,
    views: 79000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8405051-L.jpg',
    category: mockCategories.find((c) => c.id === 'tech'),
    stock: 14,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 21).toISOString(),
  },
  {
    id: 17,
    title: 'Thuật toán chuyên sâu',
    author: 'Thomas H. Cormen',
    publisher: 'MIT Press',
    year: 2009,
    pages: 1292,
    price: 499000,
    originalPrice: 599000,
    discountPercent: 16,
    rating: 4.8,
    ratingCount: 2100,
    sold: 3200,
    views: 48000,
    coverUrl: 'https://covers.openlibrary.org/b/id/10543231-L.jpg',
    category: mockCategories.find((c) => c.id === 'tech'),
    stock: 5,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 22).toISOString(),
  },
  {
    id: 18,
    title: 'Tối ưu hóa mã nguồn (Refactoring)',
    author: 'Martin Fowler',
    publisher: 'Addison-Wesley',
    year: 2018,
    pages: 448,
    price: 329000,
    originalPrice: 399000,
    discountPercent: 17,
    rating: 4.9,
    ratingCount: 1800,
    sold: 2900,
    views: 35000,
    coverUrl: 'https://covers.openlibrary.org/b/id/9643196-L.jpg',
    category: mockCategories.find((c) => c.id === 'tech'),
    stock: 9,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 23).toISOString(),
  },
  {
    id: 19,
    title: 'Giết con chim nhại',
    author: 'Harper Lee',
    publisher: 'NXB Nhã Nam',
    year: 1960,
    pages: 371,
    price: 99000,
    originalPrice: 129000,
    discountPercent: 23,
    rating: 4.8,
    ratingCount: 12000,
    sold: 18000,
    views: 145000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8141477-L.jpg',
    category: mockCategories.find((c) => c.id === 'fiction'),
    stock: 22,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 24).toISOString(),
  },
  {
    id: 20,
    title: 'Một chín tám tư (1984)',
    author: 'George Orwell',
    publisher: 'NXB Nhã Nam',
    year: 1949,
    pages: 350,
    price: 89000,
    originalPrice: 110000,
    discountPercent: 19,
    rating: 4.7,
    ratingCount: 14000,
    sold: 21000,
    views: 180000,
    coverUrl: 'https://covers.openlibrary.org/b/id/9266782-L.jpg',
    category: mockCategories.find((c) => c.id === 'fiction'),
    stock: 18,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 25).toISOString(),
  },
  {
    id: 21,
    title: 'Đại gia Gatsby',
    author: 'F. Scott Fitzgerald',
    publisher: 'NXB Nhã Nam',
    year: 1925,
    pages: 250,
    price: 79000,
    originalPrice: 99000,
    discountPercent: 20,
    rating: 4.5,
    ratingCount: 9500,
    sold: 14000,
    views: 115000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8231945-L.jpg',
    category: mockCategories.find((c) => c.id === 'fiction'),
    stock: 25,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 26).toISOString(),
  },
  {
    id: 22,
    title: 'Người bán hàng vĩ đại nhất thế giới',
    author: 'Og Mandino',
    publisher: 'NXB Trẻ',
    year: 1968,
    pages: 180,
    price: 69000,
    originalPrice: 89000,
    discountPercent: 22,
    rating: 4.7,
    ratingCount: 6200,
    sold: 12500,
    views: 93000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8225266-L.jpg',
    category: mockCategories.find((c) => c.id === 'self-help'),
    stock: 30,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 27).toISOString(),
  },
  {
    id: 23,
    title: 'Percy Jackson & Kẻ cắp tia chớp',
    author: 'Rick Riordan',
    publisher: 'NXB Kim Đồng',
    year: 2005,
    pages: 400,
    price: 119000,
    originalPrice: 149000,
    discountPercent: 20,
    rating: 4.7,
    ratingCount: 8000,
    sold: 11000,
    views: 95000,
    coverUrl: 'https://covers.openlibrary.org/b/id/10433246-L.jpg',
    category: mockCategories.find((c) => c.id === 'comics'),
    stock: 15,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 28).toISOString(),
  },
  {
    id: 24,
    title: 'Cô bé Matilda tinh nghịch',
    author: 'Roald Dahl',
    publisher: 'NXB Kim Đồng',
    year: 1988,
    pages: 240,
    price: 85000,
    originalPrice: 105000,
    discountPercent: 19,
    rating: 4.8,
    ratingCount: 5200,
    sold: 7900,
    views: 71000,
    coverUrl: 'https://covers.openlibrary.org/b/id/10492341-L.jpg',
    category: mockCategories.find((c) => c.id === 'kids'),
    stock: 20,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 29).toISOString(),
  },
  {
    id: 25,
    title: 'Anh chàng Hobbit',
    author: 'J.R.R. Tolkien',
    publisher: 'NXB Nhã Nam',
    year: 1937,
    pages: 380,
    price: 139000,
    originalPrice: 179000,
    discountPercent: 22,
    rating: 4.8,
    ratingCount: 11000,
    sold: 15000,
    views: 130000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8404285-L.jpg',
    category: mockCategories.find((c) => c.id === 'fiction'),
    stock: 12,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 30).toISOString(),
  },
  {
    id: 26,
    title: 'Cha giàu Cha nghèo',
    author: 'Robert Kiyosaki',
    publisher: 'NXB Trẻ',
    year: 1997,
    pages: 384,
    price: 119000,
    originalPrice: 149000,
    discountPercent: 20,
    rating: 4.6,
    ratingCount: 18000,
    sold: 45000,
    views: 310000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8225266-L.jpg',
    category: mockCategories.find((c) => c.id === 'education'),
    stock: 40,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 31).toISOString(),
  },
  {
    id: 27,
    title: 'Kinh điển về khởi nghiệp',
    author: 'Bill Aulet',
    publisher: 'NXB Tổng hợp',
    year: 2013,
    pages: 368,
    price: 185000,
    originalPrice: 220000,
    discountPercent: 15,
    rating: 4.7,
    ratingCount: 3800,
    sold: 6200,
    views: 52000,
    coverUrl: 'https://covers.openlibrary.org/b/id/9254859-L.jpg',
    category: mockCategories.find((c) => c.id === 'business'),
    stock: 15,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 32).toISOString(),
  },
  {
    id: 28,
    title: 'Đắc nhân tâm',
    author: 'Dale Carnegie',
    publisher: 'NXB Tổng hợp',
    year: 1936,
    pages: 320,
    price: 86000,
    originalPrice: 110000,
    discountPercent: 21,
    rating: 4.8,
    ratingCount: 28000,
    sold: 89000,
    views: 540000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8225266-L.jpg',
    category: mockCategories.find((c) => c.id === 'self-help'),
    stock: 50,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 33).toISOString(),
  },
  {
    id: 29,
    title: 'Thần thoại Hy Lạp',
    author: 'Nguyễn Văn Khỏa',
    publisher: 'NXB Văn học',
    year: 2012,
    pages: 512,
    price: 145000,
    originalPrice: 180000,
    discountPercent: 19,
    rating: 4.6,
    ratingCount: 3100,
    sold: 5800,
    views: 45000,
    coverUrl: 'https://covers.openlibrary.org/b/id/8141477-L.jpg',
    category: mockCategories.find((c) => c.id === 'fiction'),
    stock: 12,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 34).toISOString(),
  },
  {
    id: 30,
    title: 'Quốc gia khởi nghiệp',
    author: 'Dan Senor',
    publisher: 'NXB Thế giới',
    year: 2009,
    pages: 412,
    price: 139000,
    originalPrice: 169000,
    discountPercent: 17,
    rating: 4.5,
    ratingCount: 6700,
    sold: 14500,
    views: 120000,
    coverUrl: 'https://covers.openlibrary.org/b/id/9254859-L.jpg',
    category: mockCategories.find((c) => c.id === 'business'),
    stock: 18,
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 35).toISOString(),
  },
]

function includesIgnoreCase(haystack: string, needle: string) {
  return haystack.toLowerCase().includes(needle.toLowerCase())
}

export function mockGetCategories(): Category[] {
  return mockCategories
}

export function mockGetBooks(params?: {
  q?: string
  categoryId?: string | number
  minPrice?: number
  maxPrice?: number
  page?: number
  pageSize?: number
  sort?: 'newest' | 'title_asc' | 'rating_desc'
}): PageResult<Book> {
  const q = params?.q?.trim() ?? ''
  const categoryId = params?.categoryId
  const minPrice = params?.minPrice
  const maxPrice = params?.maxPrice
  const page = Math.max(1, Number(params?.page ?? 1) || 1)
  const pageSize = Math.max(1, Math.min(48, Number(params?.pageSize ?? 12) || 12))
  const sort = params?.sort ?? 'newest'

  let items = [...mockBooks]

  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    items = items.filter((b) => String(b.category?.id ?? '') === String(categoryId))
  }

  if (q) {
    items = items.filter(
      (b) =>
        includesIgnoreCase(b.title, q) ||
        (b.author ? includesIgnoreCase(b.author, q) : false) ||
        (b.category?.name ? includesIgnoreCase(b.category.name, q) : false),
    )
  }

  if (typeof minPrice === 'number' && !Number.isNaN(minPrice)) {
    items = items.filter((b) => b.price >= minPrice)
  }
  if (typeof maxPrice === 'number' && !Number.isNaN(maxPrice)) {
    items = items.filter((b) => b.price <= maxPrice)
  }

  items.sort((a, b) => {
    if (sort === 'title_asc') return a.title.localeCompare(b.title, 'vi', { sensitivity: 'base' })
    if (sort === 'rating_desc') return (b.rating ?? 0) - (a.rating ?? 0)
    const da = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const db = b.createdAt ? new Date(b.createdAt).getTime() : 0
    return db - da
  })

  const total = items.length
  const start = (page - 1) * pageSize
  const paged = items.slice(start, start + pageSize)

  return { items: paged, page, pageSize, total }
}

export function mockGetBook(id: string | number): Book | undefined {
  return mockBooks.find((b) => String(b.id) === String(id))
}

export function mockGetRelatedBooks(book: Book, limit = 6) {
  const catId = book.category?.id
  const items = mockBooks
    .filter((b) => String(b.id) !== String(book.id))
    .filter((b) => (catId ? String(b.category?.id) === String(catId) : true))
    .sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0))
    .slice(0, limit)
  return items
}

export type NewsItem = {
  id: string
  title: string
  date: string
  tag: 'Sự kiện' | 'Chuyển đổi số' | 'Cẩm nang' | 'Sách mới'
  coverUrl: string
  excerpt: string
  content: string
}

export const mockNews: NewsItem[] = [
  {
    id: 'ngay-sach-van-hoa-doc',
    title: 'Tuần lễ Sách & Văn hóa đọc 2026 tại Hệ thống Thư viện Tri Thức',
    date: '10/06/2026',
    tag: 'Sự kiện',
    coverUrl: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Chuỗi hoạt động trưng bày đầu sách chuyên đề, tọa đàm kỹ năng đọc và hướng dẫn tra cứu thư viện số dành cho bạn đọc.',
    content: 'Nhằm lan tỏa thói quen đọc sách bền vững trong cộng đồng học tập và nghiên cứu, Thư viện Tri Thức tổ chức Tuần lễ Sách & Văn hóa đọc 2026 từ ngày 10/06 đến 17/06.\n\nTại không gian đọc chính, thư viện trưng bày hơn 300 đầu sách tuyển chọn thuộc các nhóm ngành công nghệ thông tin, kinh tế học, kỹ năng tư duy và văn học kinh điển. Bạn đọc tham dự có thể đăng ký thẻ thư viện trực tuyến, trải nghiệm công cụ gợi ý đầu sách Toro và tham gia các buổi chia sẻ phương pháp đọc sâu cùng diễn giả khách mời.',
  },
  {
    id: 'chuyen-doi-so-quan-ly-thu-vien',
    title: 'Số hóa quy trình quản lý kho sách và lưu thông mượn – trả hiện đại',
    date: '06/06/2026',
    tag: 'Chuyển đổi số',
    coverUrl: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Áp dụng quản lý đầu sách theo số lượng bản sẵn sàng, tự động theo dõi hạn trả 14 ngày và thống kê lưu thông minh bạch.',
    content: 'Quản lý thư viện hiện đại đòi hỏi sự chính xác và minh bạch từ khâu biên mục đầu sách đến theo dõi từng lượt mượn – trả. Hệ thống Thư viện Tri Thức số hóa toàn bộ sổ theo dõi lưu thông, giúp thủ thư kiểm soát nhanh số bản sách còn trên kệ, gia hạn phiếu mượn kịp thời và thống kê tình trạng quá hạn theo thời gian thực.\n\nNhờ chuẩn hóa dữ liệu độc giả gắn liền với tài khoản đăng nhập, thời gian xử lý một lượt mượn hoặc hoàn trả sách tại quầy được rút ngắn xuống chỉ còn vài giây, hạn chế tối đa sai sót ghi chép thủ công.',
  },
  {
    id: 'cam-nang-su-dung-toro',
    title: 'Hướng dẫn khai thác Trợ lý đọc sách Toro để tìm và tóm tắt sách nhanh',
    date: '02/06/2026',
    tag: 'Cẩm nang',
    coverUrl: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Cách đặt câu hỏi theo chủ đề học tập và tóm tắt ý chính trước khi quyết định mượn đọc một cuốn sách mới.',
    content: 'Trước khi lựa chọn một cuốn sách chuyên ngành hoặc kỹ năng mới, việc nắm được cấu trúc nội dung cốt lõi giúp bạn đọc tiết kiệm đáng kể thời gian.\n\n1. Truy cập khung Trợ lý Toro trên trang chủ hoặc bấm nút Tóm tắt ở bất kỳ thẻ sách nào.\n2. Nhập nhu cầu cụ thể (ví dụ: sách về tối ưu mã nguồn, thói quen tốt, văn học nhẹ nhàng).\n3. Đối chiếu gợi ý từ Toro với phần thông số số trang, năm xuất bản ở trang chi tiết sách rồi lưu vào danh sách đọc cá nhân.',
  },
  {
    id: 'bo-sung-sach-cong-nghe-2026',
    title: 'Bổ sung bộ sưu tập sách Công nghệ & Thiết kế hệ thống cho quý III/2026',
    date: '29/05/2026',
    tag: 'Sách mới',
    coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Nhiều tựa sách nền tảng về Clean Code, Refactoring và thiết kế hệ thống phân tán đã sẵn sàng trên kệ Công nghệ.',
    content: 'Đáp ứng nhu cầu tìm hiểu chuyên sâu của sinh viên và kỹ sư phần mềm, Thư viện Tri Thức vừa hoàn tất biên mục bổ sung nhóm sách Công nghệ thông tin và Kỹ thuật phần mềm.\n\nCác đầu sách tiêu biểu như Clean Code, Thiết kế hệ thống chuyên sâu và Tối ưu hóa mã nguồn đã được cập nhật đầy đủ mô tả, vị trí kệ và số lượng bản sẵn sàng trên hệ thống tra cứu trực tuyến.',
  },
  {
    id: 'phuong-phap-doc-sau',
    title: '5 phương pháp đọc sách chuyên sâu và ghi chép chủ động cho người bận rộn',
    date: '24/05/2026',
    tag: 'Cẩm nang',
    coverUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Áp dụng kỹ thuật SQ3R và tóm lược ý chính giúp tăng khả năng ghi nhớ và vận dụng kiến thức vào thực tế.',
    content: 'Đọc nhiều nhưng khó nhớ lâu là trở ngại phổ biến của nhiều bạn đọc. Trong chuyên mục cẩm nang kỳ này, thư viện tổng hợp 5 bước đọc hiệu quả từ các nhà nghiên cứu phương pháp học tập:\n\n1. Xác định câu hỏi cần giải đáp trước khi mở sách.\n2. Đọc lướt mục lục để nắm bức tranh tổng thể.\n3. Ghi chú ngắn bằng ngôn từ của chính bạn sau mỗi chương.\n4. Dành 10 phút ôn lại các điểm cốt lõi trước khi trả sách đúng hạn.\n5. Trao đổi cùng cộng đồng đọc sách để mở rộng góc nhìn.',
  },
  {
    id: 'tu-sach-cong-dong-tri-thuc',
    title: 'Tổng kết chương trình Kết nối Tủ sách Cộng đồng & Chia sẻ Tri thức mở',
    date: '18/05/2026',
    tag: 'Sự kiện',
    coverUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Hơn 1.200 bản sách tham khảo và sách thiếu nhi đã được phân loại, phục hồi và đưa vào luân chuyển tại các điểm đọc cơ sở.',
    content: 'Chương trình Kết nối Tủ sách Cộng đồng năm 2026 do Thư viện Tri Thức phối hợp cùng các đơn vị xuất bản đối tác đã hoàn tất phân loại và bàn giao hơn 1.200 đầu sách thiết yếu cho các phòng đọc cộng đồng.\n\nToàn bộ đầu sách được gắn mã theo dõi và hướng dẫn quản lý lưu thông bài bản, góp phần duy trì nguồn sách bền vững cho học sinh và bạn đọc ở nhiều khu vực.',
  },
]

export function mockGetNews() {
  return mockNews
}

export function mockGetNewsById(id: string) {
  return mockNews.find((n) => n.id === id)
}

export function mockGetHomeSections() {
  const byNewest = [...mockBooks].sort((a, b) => {
    const da = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const db = b.createdAt ? new Date(b.createdAt).getTime() : 0
    return db - da
  })
  const byViews = [...mockBooks].sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
  const bySold = [...mockBooks].sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0))

  const featuredCollections = [
    { id: 'col-1', title: 'Bộ sưu tập Kỹ năng', subtitle: 'Tập trung – Thói quen – Hiệu suất', items: bySold.slice(0, 4) },
    { id: 'col-2', title: 'Bộ sưu tập Công nghệ', subtitle: 'Clean Code & thực hành', items: byViews.filter((b) => b.category?.id === 'tech').slice(0, 4) },
  ]

  const weeklyRanking = bySold.slice(0, 6)

  const banners = [
    {
      id: 'bn-author',
      title: 'Tác giả của tháng',
      subtitle: 'Nguyễn Nhật Ánh',
      imageUrl: '/icons/author-avatar.png',
      href: '/books?q=Nguy%E1%BB%85n%20Nh%E1%BA%ADt%20%C3%81nh',
    },
    {
      id: 'bn-1',
      title: 'Siêu sale tuần này',
      subtitle: 'Giảm đến 30% cho sách kỹ năng & công nghệ',
      imageUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1600&q=80',
      href: '/collections/tech',
    },
    {
      id: 'bn-2',
      title: 'Sách mới cập nhật',
      subtitle: 'Khám phá xu hướng đọc mới nhất',
      imageUrl: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1600&q=80',
      href: '/books?sort=newest',
    },
    {
      id: 'bn-3',
      title: 'Bộ sưu tập nổi bật',
      subtitle: 'Top sách được xem nhiều trong cộng đồng',
      imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1600&q=80',
      href: '/collections/business',
    },
  ]

  const news = mockNews.map((n) => ({ id: n.id, title: n.title, date: n.date, tag: n.tag }))

  return {
    banners,
    sections: {
      newest: byNewest.slice(0, 8),
      mostViewed: byViews.slice(0, 8),
      weeklyRanking,
    },
    featuredCollections,
    news,
  }
}

