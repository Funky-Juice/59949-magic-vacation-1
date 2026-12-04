"use strict";

const fs = require("fs");
const path = require("path");
const gulp = require("gulp");
const rename = require("gulp-rename");
const sharp = require("sharp");
const svgstore = require("gulp-svgstore");

sharp.cache(false);

async function walk(dir) {
  const entries = await fs.promises.readdir(dir, {withFileTypes: true});
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...await walk(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

async function replaceWithSharp(file, transform) {
  const temporary = `${file}.${process.pid}.tmp`;
  const pipeline = sharp(file);

  try {
    await transform(pipeline).toFile(temporary);
  } finally {
    pipeline.destroy();
  }

  await fs.promises.rm(file, {force: true});
  await fs.promises.rename(temporary, file);
}

gulp.task("images", async function () {
  const files = await walk("source/img");

  for (const file of files) {
    const extension = path.extname(file).toLowerCase();

    if (extension === ".png") {
      await replaceWithSharp(file, (image) => image.png({compressionLevel: 9, adaptiveFiltering: true}));
    } else if (extension === ".jpg" || extension === ".jpeg") {
      await replaceWithSharp(file, (image) => image.jpeg({progressive: true, quality: 100}));
    }
  }
});

gulp.task("webp", async function () {
  const files = await walk("source/img");

  await Promise.all(files.map(async (file) => {
    const extension = path.extname(file).toLowerCase();

    if (extension !== ".png" && extension !== ".jpg" && extension !== ".jpeg") {
      return;
    }

    const output = file.replace(/\.(png|jpe?g)$/i, ".webp");
    await sharp(file).webp({quality: 90}).toFile(output);
  }));
});

gulp.task("sprite", function () {
  return gulp.src("source/img/*.svg")
    .pipe(svgstore({inlineSvg: true}))
    .pipe(rename("sprite_auto.svg"))
    .pipe(gulp.dest("source/img"));
});
