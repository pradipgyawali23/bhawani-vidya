import sharp from "sharp";
for(const width of [360,520,680]){
 await sharp("public/assembly.png").resize({width}).webp({quality:86}).toFile("public/campus-"+width+".webp")
}
