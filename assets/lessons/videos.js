/* The video for each lesson, shown in the lesson's Video tab (assets/lessons/lesson.js, videoView).
   Key: the lesson id (as in assets/lessons/<subject>/course.js). Value: the video's address, either
     - a file in this site, e.g. '/assets/lessons/videos/wave-speed.mp4' (put the file in assets/lessons/videos/), or
     - a YouTube or Vimeo link, which is shown in a player frame.
   A lesson that is not listed here shows an empty screen.
   After adding one, bump videos.js?v= in learn/index.html so browsers fetch the new list. */
window.LM_VIDEOS = {
};
