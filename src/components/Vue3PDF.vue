<template>
  <div class="vue-pdf-container">

    <div class="vue-pdf-tools">
      <div>
        <button @click="turnLeft" class="rotate-ccw-btn tools-btn" title="向左旋转">向左旋转</button>
        <select v-model="rotation">
          <option v-for="r in rotations" :key="r.value" :value="r.value">{{ r.text }}</option>
        </select>
        <button @click="turnRight" class="rotate-cw-btn tools-btn" title="向右旋转">向右旋转</button>
      </div>

      <div>
        <button @click="zoomOut" class="zoom-out-btn tools-btn" title="缩小">缩小</button>
        <select v-model="scale">
          <option v-for="z in zooms" :key="z.value" :value="z.value">{{ z.text }}</option>
        </select>
        <button @click="zoomIn" class="zoom-in-btn tools-btn" title="放大">放大</button>
      </div>

      <div v-if="showSearch">
        <button disabled class="search-btn" title="查找">查找</button>
        <input v-model="highlightText" placeholder="查找内容" type="text"/>
      </div>

      <div v-if="showPrint || showDownload">
        <button v-if="showPrint" @click="doPrint" class="print-btn tools-btn" title="打印">打印</button>
        <button v-if="showDownload" @click="doDownload" class="download-btn tools-btn" title="下载">下载</button>
      </div>
    </div>

    <div ref="pdfContentRef" class="vue-pdf-content">
      <VuePDF v-for="pageNum in pages" :key="pageNum"
              :pdf="pdf"
              :page="pageNum"
              :intent="intent"
              :scale="scale"
              :fit-parent="fitParent"
              :rotation="rotation"
              :hide-forms="true"
              :auto-destroy="true"
              :text-layer="showTextLayer"
              :annotation-layer="showAnnotationLayer"
              :annotations-filter="annotationsFilter"
              :watermark-text="watermark"
              :watermark-options="watermarkOptions"
              :highlight-text="highlightText"
              :highlight-options="highlightOptions"
              @loaded="emit('loaded', $event);"
              @text-loaded="emit('textLoaded', $event)"
              @xfa-loaded="emit('xfaLoaded')"
              @annotation-loaded="emit('annotationLoaded', $event)"
              @annotation="emit('annotation', $event)"
              @highlight="emit('highlight', $event)"
              class="vue-pdf-page">
        <div class="pdf-page-loading">
          正在加载...
        </div>
      </VuePDF>
    </div>

  </div>
</template>

<script setup lang="ts">
import {computed, ref, watch, Ref, onMounted} from "vue"
import {
  VuePDF,
  usePDF,
  type PDFOptions,
  AnnotationEventPayload,
  HighlightEventPayload,
  LoadedEventPayload,
  TextLayerLoadedEventPayload
} from '@tato30/vue-pdf'

const props = withDefaults(defineProps<{
      url: string,
      token?: string,
      fileName?: string,
      showSearch?: boolean,
      showDownload?: boolean,
      showPrint?: boolean,
      watermark?: string,
      cMapUrl?: string
    }>(), {
      url: '',
      token: '',
      fileName: 'filename.pdf',
      showSearch: false,
      showDownload: false,
      showPrint: false,
      watermark: '',
      cMapUrl: '/cmaps/'
    }
)

const rotations = [
  {value: 0, text: '正常'},
  {value: 90, text: '90'},
  {value: 180, text: '180'},
  {value: 270, text: '270'},
  {value: -90, text: '-90'},
  {value: -180, text: '-180'},
  {value: -270, text: '-270'},
]

const zooms = [
  {value: 0, text: '适合页宽'},
  {value: 0.25, text: '25%'},
  {value: 0.50, text: '50%'},
  {value: 0.75, text: '75%'},
  {value: 1, text: '100%'},
  {value: 1.25, text: '125%'},
  {value: 1.5, text: '150%'},
  {value: 1.75, text: '175%'},
  {value: 2, text: '200%'},
]

const scale = ref(1)
const rotation = ref(0)
const showTextLayer = ref(false)
const showAnnotationLayer = ref(false)
const annotationsFilter = ref(['Link', 'Text', 'Widget'])

const highlightText = ref('')
const highlightOptions = ref({
  completeWords: false,
  ignoreCase: true,
})

const watermarkOptions = ref({
  columns: 3,
  rows: 3,
  color: 'rgba(211, 210, 211, 0.5)',
  rotation: 45,
  fontSize: 36,
})

const options: PDFOptions = {
  onProgress: ({loaded, total}) => console.debug('loaded ', loaded, '/', total),
  onPassword: undefined,
  onError: (error: any) => console.error('error:', error),
  password: '',
}

function getReqParam() {
  showTextLayer.value = props.showSearch || false

  let reqParam;
  if (props.token) {
    reqParam = {
      url: props.url,
      cMapUrl: props.cMapUrl || '/cmaps/',
      enableXfa: false,
      withCredentials: true,
      httpHeaders: {
        Authorization: 'Bearer ' + props.token
      }
    }
  } else {
    reqParam = {
      url: props.url,
      cMapUrl: props.cMapUrl || '/cmaps/',
      enableXfa: false,
    }
  }
  return reqParam
}

const pdfContentRef = ref(null)
const pdfRef = ref(getReqParam())
const {pdf, pages, info, download, print} = usePDF(pdfRef, options)

onMounted(() => {
  watch([() => props.url, () => props.showSearch], (newValues, oldValues) => {
    if (pdfContentRef.value) {
      pdfContentRef.value.scrollTop = 0;
      pdfContentRef.value.scrollLeft = 0;
    }

    if (newValues[0] !== pdfRef.value.url || newValues[1] !== showTextLayer.value) {
      if (!newValues[0]) {
        pdf.value?.destroy()
      } else {
        pdfRef.value = getReqParam()
      }
    }
  })
})

const intent: Ref<string> = computed(() => {
  return props.showPrint ? 'print' : 'display'
})

const fitParent: Ref<boolean> = computed(() => {
  return scale.value <= 0
})

const emit = defineEmits<{
  (event: "annotation", payload: AnnotationEventPayload): void;
  (event: "highlight", payload: HighlightEventPayload): void;
  (event: "loaded", payload: LoadedEventPayload): void;
  (event: "textLoaded", payload: TextLayerLoadedEventPayload): void;
  (event: "annotationLoaded", payload: any[]): void;
  (event: "xfaLoaded"): void;
}>();

function doDownload() {
  download(props.fileName + '.pdf' || 'filename.pdf')
}

function doPrint() {
  print(150, props.fileName + '.pdf' || 'filename.pdf')
}

function zoomIn() {
  if (scale.value <= 0) {
    scale.value = 1.25
  } else if (scale.value < 2) {
    scale.value = scale.value + 0.25
  }
}

function zoomOut() {
  if (scale.value <= 0) {
    scale.value = 0.75
  } else if (scale.value > 0.25) {
    scale.value = scale.value - 0.25
  }
}

function turnLeft() {
  let r = rotation.value - 90
  if (r <= -360) {
    r += 360;
  }
  rotation.value = r;
}

function turnRight() {
  let r = rotation.value + 90
  if (r >= 360) {
    r -= 360;
  }
  rotation.value = r;
}

defineExpose({
  doDownload,
  doPrint,
});
</script>

<style>
.vue-pdf-container {
  min-width: 800px;
  min-height: 600px;
  width: 100%;
  height: 100%;
  margin: 0;
  border: 1px solid #ccc;
  border-radius: 3px;
}

.vue-pdf-content {
  height: 95%;
  margin: auto;
  overflow: auto;
  display: grid;
}

.vue-pdf-page {
  margin-top: 5px;
  margin-left: auto;
  margin-right: auto;
}

.vue-pdf-page > canvas {
  border-radius: 3px;
  border: 1px solid #ccc;
  box-shadow: 0 4px 8px 0 rgba(0, 0, 0, 0.2), 0 6px 20px 0 rgba(0, 0, 0, 0.19);
}

.vue-pdf-page .pdf-page-loading {
  text-align: center;
}

.vue-pdf-tools {
  display: flex;
  justify-content: space-between;
  background-color: #cccccc;
}

.vue-pdf-tools > div {
  display: inline-block;
  padding: 3px 5px;
  border: 1px solid #ccc;
  border-radius: 3px;
  background-color: #ccc;
}
.vue-pdf-tools > div > select {
  display: inline-block;
  outline: none;
  margin: auto 3px;
  width: 80px;
  height: 32px;
  border-radius: 3px;
  border: 1px solid #666;
  text-align: center;
  background-color: white;
  box-sizing: border-box;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 1px 2px rgba(0,0,0,0.1);
}

.vue-pdf-tools > div > select option {
  padding: 4px 8px;
  background-color: white;
  color: #333;
}

.vue-pdf-tools > div > input {
  outline: none;
  width: 100px;
  height: 32px;
  border: 1px solid #ccc;
  border-radius: 3px;
  background-color: white;
}

.vue-pdf-tools .tools-btn {
  width: 32px;
  height: 32px;
  background-size: 20px 20px;
  background-repeat: no-repeat;
  background-position: center center;
  border: 1px solid #bbb;
  text-indent: -9999px;
  overflow: hidden;
  cursor: pointer;
  background-color: #f8f8f8;
  border-radius: 3px;
  transition: all 0.2s ease;
}

.vue-pdf-tools .tools-btn:hover {
  background-color: #e8e8e8;
  border-color: #999;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.vue-pdf-tools .tools-btn:active {
  background-color: #ddd;
  border-color: #777;
  transform: scale(0.95);
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.2);
}

.vue-pdf-tools .tools-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.vue-pdf-tools .rotate-ccw-btn {
  background: url('@/components/icons/secondaryToolbarButton-rotateCcw.svg') no-repeat center center;
}

.vue-pdf-tools .rotate-cw-btn {
  background: url('@/components/icons/secondaryToolbarButton-rotateCw.svg') no-repeat center center;
}

.vue-pdf-tools .zoom-in-btn {
  background: url('@/components/icons/toolbarButton-zoomIn.svg') no-repeat center center;
}

.vue-pdf-tools .zoom-out-btn {
  background: url('@/components/icons/toolbarButton-zoomOut.svg') no-repeat center center;
}

.vue-pdf-tools .search-btn {
  background: url('@/components/icons/toolbarButton-search.svg') no-repeat center center;
  width: 32px;
  height: 32px;
  background-size: 20px 20px;
  text-indent: -9999px;
  overflow: hidden;
  border: none;
}

.vue-pdf-tools .print-btn {
  background: url('@/components/icons/toolbarButton-print.svg') no-repeat center center;
}

.vue-pdf-tools .download-btn {
  background: url('@/components/icons/toolbarButton-download.svg') no-repeat center center;
  margin-left: 3px;
}
</style>
