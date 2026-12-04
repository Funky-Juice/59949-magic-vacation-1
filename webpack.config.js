const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssoWebpackPlugin = require('csso-webpack-plugin').default;
const CopyPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const path = require('path');

module.exports = {
  entry: {
    scripts: [
      './source/js/script.js',
      './source/scss/style.scss',
      './source/index.html'
    ]
  },
  resolve: {
    extensions: [".js", ".sass", ".scss", ".css"],
    modules: ['./node_modules/'],
  },
  mode: 'development',
  devtool: 'source-map',
  devServer: {
    static: {
      directory: path.join(__dirname, 'build'),
    },
    host: '0.0.0.0',
    port: 7777,
    hot: false,
    devMiddleware: {
      writeToDisk: true,
    },
  },
  output: {
    path: path.join(__dirname, 'build'),
    publicPath: '',
    filename: 'js/script.js'
  },
  module: {
    rules: [
      {
        test: /\.s[a|c]ss$/,
        use: [
          {
            loader: MiniCssExtractPlugin.loader,
          },
          {
            loader: "css-loader",
            options: {
              sourceMap: true,
              url: false
            },
          },
          {
            loader: "sass-loader",
            options: {
              sourceMap: true,
              sassOptions: {
                silenceDeprecations: ["import"],
              },
            },
          }
        ],
      },
      {
        test: /\.css$/,
        use: [
          {
            loader: MiniCssExtractPlugin.loader,
          },
          {
            loader: "css-loader",
            options: {
              sourceMap: true,
              url: false
            },
          },
        ],
      },
      {
        test: /\.html$/,
        use: [
          {
            loader: 'html-loader',
            options: {
              sources: false
            }
          },
          {
            loader: 'posthtml-loader',
            options: {
              plugins: [
                require('posthtml-include')({ root: 'source' })
              ]
            }
          }
        ]
      }
    ]
  },
  plugins: [
    new HtmlWebpackPlugin({
      filename: 'index.html',
      template: 'source/index.html',
    }),
    new MiniCssExtractPlugin({
      filename: 'css/style.min.css',
      chunkFilename: "[id].css"
    }),
    // processAssets в Webpack 5 обрабатывает и только что созданный файл,
    // поэтому повторный postfix «min» нужно отсечь.
    new CssoWebpackPlugin({
      pluginOutputPostfix: 'min'
    }, (file) => file.endsWith('.css') && !file.includes('.min.min.')),
    new CopyPlugin({
      patterns: [
        {
          from: "source/fonts/**/*.{woff,woff2}",
          to: "fonts/[name][ext]",
          noErrorOnMissing: true,
        },
        {
          from: "**/*",
          context: path.resolve(__dirname, "source/img"),
          to: "img",
          noErrorOnMissing: true,
        },
        {
          from: "source/*.ico",
          to: "[name][ext]",
          noErrorOnMissing: true,
        },
        {
          from: "**/*",
          context: path.resolve(__dirname, "source/3d"),
          to: "3d",
          noErrorOnMissing: true,
        },
      ],
    }),
  ]
};
