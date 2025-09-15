import Vue3PDF from "@/components/Vue3PDF.vue"

export { Vue3PDF }

export default {
  install(app) {
    app.component("Vue3PDF", Vue3PDF)
  }
}
