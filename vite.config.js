import {defineConfig} from 'vite'

// Cache the engine independently of the museum, keeping both off the portrait path.
export default defineConfig({
  build:{
    rolldownOptions:{
      output:{
        codeSplitting:{groups:[
          {name:'three-core',test:/three\.core\.js$/},
          {name:'three-webgl',test:/three\.module\.js$/}
        ]}
      }
    }
  }
})
