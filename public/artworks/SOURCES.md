# 真实画作资源来源

## starry-night.jpg

- 作品：《星月夜》（The Starry Night），1889 年 6 月，油彩画布。
- 作者：文森特·梵高（Vincent van Gogh，1853–1890）。
- 馆藏：纽约现代艺术博物馆（The Museum of Modern Art, MoMA），藏品编号 472.1941。
- 馆藏资料核对：https://www.moma.org/collection/works/79802
- 图片说明及授权页：https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg
- 数字图像来源：Google Arts & Culture，经 Wikimedia Commons 提供的忠实二维画作复制图。
- 下载地址：https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/1280px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg
- 公版依据：Commons 页面明确标注 Public domain；原作者于 1890 年去世，页面列明适用于作者终身加 100 年或更短期限地区，并列明该作品于 1931 年以前发表而在美国属公版。二维公版作品的忠实摄影复制，Commons 标注无已知版权及相关权利限制。
- 公版标记：https://creativecommons.org/publicdomain/mark/1.0/
- 获取与核验日期：2026-11-09。
- 本地规格：JPEG，1280 × 1013 像素，608,178 字节，保留下载原文件，未裁切、调色或生成。
- SHA-256：`7b23f6dc53837898ccd1dd66c4caff93b7cebb7fbff68a475cd3de3f57ecc805`。

本图为 1889 年《星月夜》，不是 1888 年《罗讷河上的星夜》，也不是 AI 生成图片。页面展示应保留作品名、作者、年份和来源链接。

## water-lilies.jpg

- 作品：《睡莲》（Water Lilies / Nymphéas），1906 年，油彩画布；是《睡莲》系列中的一幅具体作品。
- 作者：克洛德·莫奈（Claude Monet，1840–1926）。
- 馆藏：芝加哥艺术博物馆（Art Institute of Chicago），藏品编号 1933.1157，Mr. and Mrs. Martin A. Ryerson Collection。
- 馆藏资料核对：https://www.artic.edu/artworks/16568/water-lilies
- 官方结构化记录：https://api.artic.edu/api/v1/artworks/16568 ，核对 title=Water Lilies、date_display=1906、artist_title=Claude Monet、main_reference_number=1933.1157、is_public_domain=true。
- 图片说明及授权页：https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Water_Lilies_-_1933.1157_-_Art_Institute_of_Chicago.jpg
- 数字图像来源：Art Institute of Chicago 的公版图像，经 Wikimedia Commons 提供的忠实二维作品复制图；Commons 记录原始上传来源为馆方 IIIF 图像。
- 下载地址：https://upload.wikimedia.org/wikipedia/commons/6/65/Claude_Monet_-_Water_Lilies_-_1933.1157_-_Art_Institute_of_Chicago.jpg
- 公版依据：馆方 API 标注 is_public_domain=true；Commons 明确标注该二维艺术品忠实复制为公版，并将数字复制标注为 CC0 1.0。Commons 说明作者于 1926 年去世，作品在终身加 95 年或更短期限地区进入公版，并说明本作品于 1931 年以前发表而在美国属公版。
- 公版标记：https://creativecommons.org/publicdomain/mark/1.0/ ；数字复制 CC0：https://creativecommons.org/publicdomain/zero/1.0/
- 获取与核验日期：2026-11-09。
- 本地规格：JPEG，3000 × 2887 像素，3,929,524 字节；保留下载原文件，未裁切、调色或生成。全屏展示时由界面按窗口比例裁边。
- SHA-256：`fa27f5bd28790b35cdd4e4ca044562c4e391bc64dd7c3165dcf8ac056adb75e2`。

本图为 1906 年芝加哥艺术博物馆藏《睡莲》1933.1157，不是《睡莲池／日本桥》；不是整个《睡莲》系列的唯一版本。sips 解码及视觉核验通过，可见无桥的水面、睡莲与倒影。

## 吉维尼睡莲池

- 场景结合原创的池岸地形和植被布局，在 Blender 中搭建并导出为 `models/monet-garden/giverny.glb`。
- 睡莲和带鸢尾的石岸由 Tripo 生成。任务分别为 `a2afa9a7-15d6-41c0-bfef-c711ce7d7d51` 和 `5dbe98c8-5da8-4982-94f4-28e3142f0134`。垂柳试作的任务为 `23b6639c-c395-4291-beb9-a6bee08eb51d`。
- 岸边老树取自 Poly Haven 的 Island Tree 03，采用 CC0 1.0。减少了叶片和细枝网格数量，并重新配色。[原作者发布页](https://polyhaven.com/a/island_tree_03)
- 林地扭枝树使用 Quaternius 的两款 Twisted Tree，采用 CC0 1.0。叶片调整为苔绿、青灰和灰紫。[扭枝树一](https://poly.pizza/m/9aWlx82xUf) · [扭枝树二](https://poly.pizza/m/7PDBpElkQr)
- 草丛和开花灌木取自 Quaternius 的 Ultimate Stylized Nature Pack，使用 `Grass_Large_Extruded` 和 `Bush_Large_Flowers`，采用 CC0 1.0。[原作者发布页](https://quaternius.com/packs/ultimatestylizednature.html)
- 天光、积雾、池水倒影、涟漪和萤火虫由 Three.js 实时渲染。`monet-garden/preview.webp` 是加载时显示的场景预览。
